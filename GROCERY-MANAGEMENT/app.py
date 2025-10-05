from flask import Flask, request, jsonify # type: ignore
from flask_cors import CORS
import os
from werkzeug.utils import secure_filename
from google import genai
from google.genai import types

# Import data and logic from utility files (must be present in the same directory)
from inventory_data import (
    get_current_inventory, get_grocery_list, add_to_pantry, add_to_grocery_list, find_item_in_pantry
)
from ocr_utils import scan_receipt_with_gemini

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

# --- Tool Definitions (for ChatBot) ---

def add_item_to_list(item_name: str) -> str:
    """
    Adds a specified item to the user's Smart Grocery List. Use this when the user says they need to buy something.
    """
    if add_to_grocery_list(item_name):
        return f"Successfully added '{item_name}' to the grocery list."
    return f"'{item_name}' is already on the grocery list."

def check_pantry_inventory(item_name: str) -> str:
    """
    Checks the current pantry inventory for a specific item and its expiry date. Use this when the user asks what they have.
    """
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
    
    try:
        # Start a chat session with tool definitions
        chat = gemini_client.chats.create(model=CONVERSATIONAL_MODEL, tools=tools)
        response = chat.send_message(question)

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
            final_response = chat.send_message(tool_responses)
            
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



