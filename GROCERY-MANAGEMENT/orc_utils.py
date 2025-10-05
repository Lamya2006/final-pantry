import os
import json
from google import genai
from google.genai import types

# Initialize the Gemini Client
# The client automatically looks for the GEMINI_API_KEY environment variable.
try:
    client = genai.Client()
except Exception as e:
    print(f"Error initializing Gemini client. Ensure GEMINI_API_KEY environment variable is set. Error: {e}")
    client = None

# Define the JSON Schema for structured output
RECEIPT_SCHEMA = types.Schema(
    type=types.Type.ARRAY,
    description="A list of items and their prices extracted from the receipt.",
    items=types.Schema(
        type=types.Type.OBJECT,
        properties={
            "name": types.Schema(
                type=types.Type.STRING,
                description="The cleaned name of the product purchased (e.g., 'Brown Eggs')."
            ),
            "price": types.Schema(
                type=types.Type.NUMBER,
                description="The price of the single item."
            )
        },
        required=["name", "price"]
    )
)

def scan_receipt_with_gemini(image_path: str):
    """
    Analyzes a receipt image using Gemini Vision to extract structured item data.

    Args:
        image_path: The file path to the uploaded receipt image.

    Returns:
        A list of dictionaries containing {'name': str, 'price': float} or None/mock data on error.
    """
    if not client:
        print("Gemini client is not available. Returning mock data for testing.")
        # Mock data ensures the frontend ScanResults component can still be tested
        return [
            {"name": "MOCK: Orange Juice", "price": 4.50},
            {"name": "MOCK: Whole Milk", "price": 3.29},
            {"name": "MOCK: Bagels (6-pack)", "price": 2.99},
        ]

    try:
        # 1. Read the image file and convert it to a Part for the API
        with open(image_path, "rb") as f:
            image_bytes = f.read()
        
        # Simple assumption of image MIME type (you might need to refine this based on the uploaded file type)
        mime_type = 'image/jpeg' 
        
        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=mime_type
        )
        
        # 2. Define the system instruction and user prompt
        system_instruction = (
            "You are a receipt scanner that specializes in structured data extraction. "
            "Your task is to identify product names and their final purchase prices (excluding tax/total) from the image. "
            "Return the output as a JSON array according to the provided schema. Do not include any explanatory text."
        )

        prompt = (
            "Extract the purchased items and their individual prices from this receipt. "
            "Filter out non-product lines like subtotals, taxes, and change due. "
            "Return only the structured JSON data."
        )

        # 3. Configure the generation request for JSON output
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=RECEIPT_SCHEMA
        )

        # 4. Make the multimodal API call
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[prompt, image_part],
            config=config,
        )

        # 5. Process the JSON response
        try:
            # The model should return pure JSON due to the configuration
            extracted_data = json.loads(response.text)
            return extracted_data
        except json.JSONDecodeError:
            print(f"Error decoding JSON response from Gemini: {response.text}")
            return None

    except Exception as e:
        print(f"Gemini OCR call failed: {e}")
        return None
