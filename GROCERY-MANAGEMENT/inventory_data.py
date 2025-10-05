import datetime
import random

# --- Helper Functions ---

def get_random_expiry_date(days_offset):
    """Generates a mock expiry date string based on a random offset."""
    date = datetime.date.today() + datetime.timedelta(days=days_offset)
    return date.strftime("%Y-%m-%d")

def calculate_days_left(expiry_date_str):
    """Calculates days left until expiry, returns a tuple (days_left, is_alert)."""
    try:
        expiry_date = datetime.datetime.strptime(expiry_date_str, "%Y-%m-%d").date()
        today = datetime.date.today()
        days_left = (expiry_date - today).days
        
        # Alert if expiring within 3 days or already expired
        is_alert = days_left <= 3 
        
        return days_left, is_alert
    except ValueError:
        return 999, False # Default for invalid date format

# --- Initial Mock Data ---

# Initialize PANTRY_INVENTORY with structured data
PANTRY_INVENTORY = [
    {
        "id": "item1",
        "name": "Milk",
        "category": "Dairy",
        "quantity": "1 Gallon",
        "expiry_date": get_random_expiry_date(random.randint(2, 7)),
        "allergens": ["Dairy"],
    },
    {
        "id": "item2",
        "name": "Bread (Whole Wheat)",
        "category": "Grains",
        "quantity": "1 Loaf",
        "expiry_date": get_random_expiry_date(random.randint(5, 10)),
        "allergens": ["Gluten"],
    },
    {
        "id": "item3",
        "name": "Yogurt (Strawberry)",
        "category": "Dairy",
        "quantity": "4 Cups",
        "expiry_date": get_random_expiry_date(random.randint(-2, 1)), # Mock some expired items
        "allergens": ["Dairy"],
    },
]

# Initialize the Smart Grocery List
SMART_GROCERY_LIST = [
    "Spinach (for the healthy dinner)",
    "Eggs",
    "Chicken Breast"
]


# --- Public Functions ---

def get_current_inventory():
    """Returns the processed pantry inventory with days_left and alerts."""
    processed_inventory = []
    for item in PANTRY_INVENTORY:
        days_left, is_alert = calculate_days_left(item['expiry_date'])
        processed_item = item.copy()
        processed_item['days_left'] = days_left
        processed_item['is_alert'] = is_alert
        processed_inventory.append(processed_item)
    return processed_inventory

def get_grocery_list():
    """Returns the current grocery list."""
    return SMART_GROCERY_LIST

def add_to_pantry(item_name, category="Scanned Item"):
    """Adds a new item to the pantry with a mock expiry date (7-21 days)."""
    new_id = f"item{len(PANTRY_INVENTORY) + 1}"
    new_item = {
        "id": new_id,
        "name": item_name.strip(),
        "category": category,
        "quantity": "1 unit",
        "expiry_date": get_random_expiry_date(random.randint(7, 21)),
        "allergens": [],
    }
    PANTRY_INVENTORY.append(new_item)
    return {"status": "success", "id": new_id}

def add_to_grocery_list(item_name):
    """Adds an item to the grocery list if it's not already there."""
    if item_name.strip() not in SMART_GROCERY_LIST:
        SMART_GROCERY_LIST.append(item_name.strip())
        return True
    return False

def find_item_in_pantry(item_name):
    """Checks the pantry for an item (used by the Gemini tool)."""
    for item in PANTRY_INVENTORY:
        if item_name.lower() in item['name'].lower():
            days_left, _ = calculate_days_left(item['expiry_date'])
            status = "expired" if days_left < 0 else "still fresh"
            return f"Found {item['name']} in your pantry. It is {status} and expires on {item['expiry_date']}."
    return f"Could not find {item_name} in the pantry."
