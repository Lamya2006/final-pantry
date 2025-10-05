import axios from 'axios';

// Base URL for the Flask backend
const API_URL = 'http://127.0.0.1:5000/api';

/**
 * 1. CORE DATA FETCHING
 */

// Fetches the current pantry inventory.
export const fetchPantryData = async () => {
    try {
        const response = await axios.get(`${API_URL}/pantry`);
        return response.data;
    } catch (error) {
        console.error("Error fetching pantry data:", error);
        return [];
    }
};

// Fetches the smart shopping list (user requests + suggestions).
export const fetchSmartList = async () => {
    try {
        const response = await axios.get(`${API_URL}/grocery_list`);
        return response.data;
    } catch (error) {
        console.error("Error fetching smart list:", error);
        return [];
    }
};


/**
 * 2. CHATBOT COMMUNICATION
 */

// Sends a message to the Gemini Pantry Twin and handles the response/tool-use.
export const postChatMessage = async (question) => {
    try {
        const response = await axios.post(`${API_URL}/converse`, { question });
        return response.data;
    } catch (error) {
        console.error("Error posting chat message:", error);
        return { status: "error", message: "Failed to connect to the Pantry Twin." };
    }
};

/**
 * 3. OCR & PANTRY UPDATES
 */

// Simulates sending an image file to the backend for OCR.
// The Flask backend must process the image and return the extracted items.
export const scanReceiptImage = async (file) => {
    // NOTE: This is a placeholder. You'll need to update your Flask backend 
    // to accept FormData and process the file.
    console.log(`Sending file: ${file.name} for OCR...`);
    
    // TEMPORARY MOCK RESPONSE - REPLACE WITH REAL BACKEND CALL
    await new Promise(resolve => setTimeout(1500, resolve));
    return [
        { name: "Brown Eggs", price: 5.99 },
        { name: "Carrots 1LB", price: 1.49 },
        { name: "Pepper Jack Cheese", price: 5.49 },
        { name: "Milk", price: 3.99 },
    ];
};

// Adds items extracted from the receipt scan to the main pantry inventory.
export const addScannedItemsToPantry = async (items) => {
    try {
        // Items should be an array of { name: string, price?: number }
        const response = await axios.post(`${API_URL}/add_scanned_items`, { items });
        return response.data;
    } catch (error) {
        console.error("Error adding scanned items to pantry:", error);
        return { status: "error", message: "Failed to add items to pantry." };
    }
};
