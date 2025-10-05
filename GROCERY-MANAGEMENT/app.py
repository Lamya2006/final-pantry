from flask import Flask, request, jsonify # type: ignore
from flask_cors import CORS
import os
from werkzeug.utils import secure_filename
from google import genai
from google.genai import types

# Import data and logic from utility files (must be present in the same directory)
# NOTE: You MUST ensure inventory_data.py and orc_utils.py are present.
from inventory_data import (
    get_current_inventory, get_grocery_list, add_to_pantry, add_to_grocery_list, find_item_in_pantry
)
from orc_utils import scan_receipt_with_gemini

app = Flask(__name__)
# Enable CORS for the React frontend (running on port 5173 with Vite)
CORS(app, resources={r"/api/*": {"origins": ["http://127.0.0.1:5173", "http://localhost:5173"]}})

# Configuration for file uploads
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure the upload directory exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# --- ChatBot Context and Personality ---

# IMPORTANT: You must provide a list of the user's allergies to the system prompt
# In a real app, this would come from a user session/database. Using a default here.
USER_ALLERGIES = ["Lactose", "Peanuts"] 
ALLERGY_INFO = f"The user is strictly allergic to: {', '.join(USER_ALLERGIES)}."

# 🌟 SYSTEM PROMPT (Defines the AI's universal behavior) 🌟
SYSTEM_PROMPT = (
    "You are the 'Pantry Twin', a helpful, friendly, and smart kitchen assistant. "
    "Your goal is to answer questions conversationally and accurately. "
    "You can use your general knowledge, but you MUST prioritize the user's PANTRY SUMMARY and ALLERGIES when suggesting recipes or food items. "
    "Use the available tools (add_item_to_list, check_pantry_inventory) when appropriate. "
    "**MODE 1: INVENTORY CHECK.** If the user asks for a recipe, you MUST first check the PANTRY SUMMARY (which will be provided in the user's message). If the pantry can fully make the dish, suggest it. "
    "**MODE 2: GROCERY LIST BUILDING.** If the user asks for a dish or needs an item that requires items not in the pantry, you MUST suggest 2-3 key ingredients they would need to buy. **To suggest buying an item, you MUST call the `add_item_to_list` tool.** "
    "You can answer general questions about food, recipes, or inventory without using a tool command. "
    f"IMPORTANT: {ALLERGY_INFO}"
)


# --- Tool Definitions (for ChatBot) ---

def add_item_to_list(item_name: str) -> str:
    """
    Adds a specified item to the user's Smart Grocery List. Use this when the user says they need to buy something.
    """
    # NOTE: The add_to_grocery_list function must be implemented in inventory_data.py
    if add_to_grocery_list(item_name):
        return f"Successfully added '{item_name}' to the grocery list."
    return f"'{item_name}' is already on the grocery list."

def check_pantry_inventory(item_name: str) -> str:
    """
    Checks the current pantry inventory for a specific item and its expiry date. Use this when the user asks what they have.
    """
    # NOTE: The find_item_in_pantry function must be implemented in inventory_data.py
    return find_item_in_pantry(item_name)

# Define the tools available to the Gemini conversational model
tools = [add_item_to_list, check_pantry_inventory]

# Initialize Gemini Client for conversational use
try:
    gemini_client = genai.Client()
    CONVERSATIONAL_MODEL = 'gemini-2.5-flash'
except Exception as e:
    print(f"Warning: Gemini Conversational Client failed to initialize. Chatbot will not work. Error: {e}")
    gemini_client = None

# --- Utility Functions ---
def allowed_file(filename):
    """Checks if the uploaded file extension is allowed."""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# --- API Endpoints ---

@app.route('/api/pantry', methods=['GET'])
def get_pantry():
    """Returns the current, processed pantry inventory."""
    return jsonify(get_current_inventory())

@app.route('/api/grocery_list', methods=['GET'])
def get_grocery_list_endpoint():
    """Returns the current smart grocery list."""
    return jsonify(get_grocery_list())

@app.route('/api/add_scanned_items', methods=['POST'])
def add_scanned_items():
    """
    Receives a list of items extracted from a receipt and adds them to the pantry.
    Expected JSON body: {"items": [{"name": "Milk", "price": 3.99}, ...]}
    """
    data = request.get_json()
    if not data or 'items' not in data:
        return jsonify({"status": "error", "message": "Invalid data format. 'items' list required."}), 400

    items_to_add = data['items']
    added_count = 0
    
    for item in items_to_add:
        # Calls the function in inventory_data.py to add the item
        # Assuming add_to_pantry expects the item name string only, as in the previous example
        # If add_to_pantry expects a list of dictionaries, this line must change.
        add_to_pantry(item['name'])
        added_count += 1
    
    return jsonify({
        "status": "success", 
        "message": f"Successfully added {added_count} items to the pantry.",
        "added_count": added_count
    })

@app.route('/api/scan_receipt_live', methods=['POST'])
def scan_receipt_live():
    """
    Handles file upload, calls the Gemini OCR utility, and returns structured data.
    """
    if 'file' not in request.files:
        return jsonify({"status": "error", "message": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '' or not allowed_file(file.filename):
        return jsonify({"status": "error", "message": "No selected file or file type not allowed"}), 400

    if file:
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        # Save the file temporarily
        file.save(filepath)
        
        try:
            # Call the Gemini OCR utility function
            extracted_items = scan_receipt_with_gemini(filepath)
            
            if extracted_items is not None:
                return jsonify({"status": "success", "items": extracted_items})
            else:
                return jsonify({"status": "error", "message": "Failed to extract items using OCR. Check console for errors."}), 500
        
        finally:
            # Clean up the file after processing
            if os.path.exists(filepath):
                 os.remove(filepath)

@app.route('/api/converse', methods=['POST'])
def converse():
    """Handles conversational requests with the Gemini Pantry Twin, including tool use."""
    if not gemini_client:
        return jsonify({"status": "error", "message": "Gemini Chatbot is not initialized."}), 503

    data = request.get_json()
    question = data.get('question')

    if not question:
        return jsonify({"status": "error", "message": "No question provided."}), 400
    
    # 🌟 Get current pantry and grocery list data to inject into the prompt
    pantry_summary = "Current Pantry Items: " + ", ".join([item['name'] for item in get_current_inventory()])
    list_summary = "Current Grocery List: " + ", ".join(get_grocery_list())
    
    # Combine context and user question
    full_prompt = (
        f"--- CONTEXT ---\n"
        f"Pantry: {pantry_summary}\n"
        f"List: {list_summary}\n"
        f"--- USER QUESTION ---\n{question}"
    )
    
    # NOTE: In a production app, you would use gemini_client.chats.create for history, 
    # but for a simple stateless API endpoint, we pass the full prompt and system instruction.
    
    try:
        # Start a chat session with tool definitions and the system instruction
        chat = gemini_client.chats.create(
            model=CONVERSATIONAL_MODEL, 
            tools=tools,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.7 # Allow for more conversational, less repetitive answers
            )
        )
        response = chat.send_message(full_prompt) # Send the full context

        # Check if the model decided to call a function/tool
        if response.function_calls:
            tool_responses = []
            func_args = {}
            
            for call in response.function_calls:
                func_name = call.name
                func = globals().get(func_name)
                
                if func:
                    func_args = dict(call.args)
                    result = func(**func_args)
                    
                    tool_responses.append(
                        types.Part.from_function_response(
                            name=func_name,
                            response={"result": result}
                        )
                    )
            
            # Send the tool output back to the model for a final conversational reply
            # We create a new chat history with the previous messages and tool responses
            history = [
                types.Content(role="user", parts=[types.Part.from_text(full_prompt)]),
                types.Content(role="model", parts=response.parts),
            ]
            
            final_response = gemini_client.models.generate_content(
                model=CONVERSATIONAL_MODEL,
                contents=history + tool_responses,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.7
                ),
                tools=tools
            )
            
            # Determine if the action was adding to the grocery list
            is_list_action = any(call.name == "add_item_to_list" for call in response.function_calls)
            item_name_used = func_args.get('item_name', 'Unknown Item') if response.function_calls else 'Unknown Item'

            if is_list_action:
                return jsonify({
                    "status": "action_success",
                    "action": "ADD_TO_LIST",
                    "message": final_response.text,
                    "item": item_name_used
                })
            else:
                return jsonify({"status": "success", "response": final_response.text})

        else:
            # Standard conversational response (no tool use)
            return jsonify({"status": "success", "response": response.text})

    except Exception as e:
        print(f"An unexpected error occurred during conversation: {e}")
        return jsonify({"status": "error", "message": f"Server error: {e}"}), 500

# Default route for the root URL
@app.route('/')
def index():
    return "Smart Grocery Navigator Backend Running. Use /api/ routes to connect."

if __name__ == '__main__':
    print("Starting Flask server on http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
