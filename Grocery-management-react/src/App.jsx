import React, { useState, useEffect } from "react";
import axios from "axios";

// Material UI Imports
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import KitchenIcon from "@mui/icons-material/Kitchen";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import VerifiedIcon from "@mui/icons-material/Verified";
import WarningIcon from "@mui/icons-material/Warning";
import ChatIcon from '@mui/icons-material/Chat';
import SendIcon from '@mui/icons-material/Send';
import DiscountIcon from '@mui/icons-material/Discount';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';

import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Alert,
  TextField,
  Input
} from "@mui/material";

// Configuration
// NOTE: API calls are mocked or use a placeholder URL as the backend environment is external.
const API_URL = "http://127.0.0.1:5000/api";

// --- UTILITY FUNCTIONS ---

/**
 * Calculates the difference between two dates in days.
 * @param {string} dateString The expiration date string.
 * @returns {number} The number of days remaining until expiration.
 */
const calculateDaysRemaining = (dateString) => {
  const expirationDate = new Date(dateString);
  const today = new Date();
  const diffTime = expirationDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// --- COMPONENT DEFINITIONS ---

/**
 * Component to display the results from the receipt scan.
 */
const ScanResults = ({ results, error }) => {
  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        Scan Error: {error}
      </Alert>
    );
  }

  if (!results || results.length === 0) {
    return (
      <Alert severity="info" sx={{ mb: 2 }}>
        No items were successfully detected on the receipt. Please try a clearer image.
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 1 }}>
      <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
        <VerifiedIcon color="success" sx={{ mr: 1 }} />
        Scan Successful - Items Detected
      </Typography>
      
      <Paper elevation={3} sx={{ maxHeight: 300, overflowY: 'auto' }}>
        <List dense>
          {results.map((item, index) => (
            <ListItem 
              key={index} 
              sx={{ borderBottom: '1px solid #eee' }}
            >
              <ListItemText
                primary={`${item.name || 'Unknown Item'} (x${item.quantity || 1})`}
                secondary={`Expires: ${item.expiration || 'N/A'}`}
              />
              <Typography variant="body2" color="textSecondary">
                {item.price ? `$${item.price.toFixed(2)}` : 'Price N/A'}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Paper>
      <Typography variant="body2" color="textPrimary" sx={{ mt: 2 }}>
        Review the list above. Click "Add Items to Pantry" to confirm.
      </Typography>
    </Box>
  );
};

/**
 * Component for uploading a receipt image.
 */
const BillForm = ({ onScan }) => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setError(null);
    } else {
      setFile(null);
      setError('Please select a valid image file (JPEG, PNG).');
    }
  };

  const handleScanClick = () => {
    if (file) {
      onScan(file);
    } else {
      setError('Please upload a receipt image first.');
    }
  };

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
      <Typography variant="subtitle1" gutterBottom>
        Upload an image of your grocery receipt for automatic inventory scanning.
      </Typography>
      
      {error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}

      <Input
        type="file"
        accept="image/jpeg,image/png"
        onChange={handleFileChange}
        fullWidth
      />
      
      {file && (
        <Typography variant="body2" color="textSecondary">
          File ready: {file.name}
        </Typography>
      )}

      <Button
        variant="contained"
        color="primary"
        onClick={handleScanClick}
        disabled={!file}
        fullWidth
        startIcon={<LocalFloristIcon />}
        sx={{ mt: 2 }}
      >
        Scan Receipt
      </Button>
    </Box>
  );
};

/**
 * Placeholder component for the ChatBot.
 */
const ChatBot = ({ chatHistory, setChatHistory, addItemToPantry, pantryItems, groceryList }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = () => {
    if (input.trim() === '') return;
    
    // Mock user message addition
    const newUserMessage = { role: 'user', parts: [{ text: input }] };
    setChatHistory([...chatHistory, newUserMessage]);
    
    // Mock response logic
    setIsLoading(true);
    setTimeout(() => {
        const mockBotResponse = { 
            role: 'model', 
            parts: [{ 
                text: `Thanks for your input! I'm currently running in mock mode. You have ${pantryItems.length} items in your pantry. How can I help you manage them?`
            }] 
        };
        setChatHistory(prev => [...prev, mockBotResponse]);
        setIsLoading(false);
    }, 1500);

    setInput('');
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', bgcolor: 'primary.main', color: 'white', borderRadius: '8px 8px 0 0' }}>
        <ChatIcon sx={{ mr: 1 }} />
        <Typography variant="h6">Smart Grocery Navigator Chat</Typography>
      </Box>
      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, bgcolor: 'grey.50' }}>
        {/* Skip system prompt */}
        {chatHistory.slice(1).map((msg, index) => ( 
          <Box 
            key={index} 
            sx={{ 
                mb: 1.5, 
                display: 'flex', 
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' 
            }}
          >
            <Paper 
              elevation={2} 
              sx={{ 
                p: 1.5, 
                maxWidth: '75%', 
                borderRadius: 2, 
                bgcolor: msg.role === 'user' ? 'primary.light' : 'white',
                color: msg.role === 'user' ? 'white' : 'text.primary',
              }}
            >
              <Typography variant="body2">{msg.parts[0].text}</Typography>
            </Paper>
          </Box>
        ))}
        {isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                <CircularProgress size={20} sx={{ mt: 1 }} />
            </Box>
        )}
      </Box>
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider', display: 'flex', alignItems: 'center' }}>
        <TextField
          fullWidth
          variant="outlined"
          size="small"
          label="Ask the Navigator..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => { if (e.key === 'Enter') handleSend(); }}
          disabled={isLoading}
        />
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleSend} 
          disabled={isLoading || input.trim() === ''} 
          sx={{ ml: 1, p: 1.2 }}
        >
          <SendIcon />
        </Button>
      </Box>
    </Box>
  );
};

/**
 * Placeholder component for the Discount Analyzer feature.
 */
const DiscountAnalyzer = () => {
  return (
    <Box sx={{ p: 3, textAlign: 'center' }}>
      <Paper elevation={3} sx={{ p: 4, bgcolor: 'secondary.light', color: 'white', borderRadius: 2 }}>
        <DiscountIcon sx={{ fontSize: 40, mb: 1 }} />
        <Typography variant="h5" gutterBottom>
          Discount Analyzer
        </Typography>
        <Typography variant="body1">
          Feature coming soon! This area will analyze your shopping list and pantry to find relevant coupons and deals.
        </Typography>
      </Paper>
    </Box>
  );
};


// --- MAIN APPLICATION COMPONENT (App) ---

const App = () => {
  const [tabIndex, setTabIndex] = useState(0);
  const [pantryItems, setPantryItems] = useState([]);
  const [groceryList, setGroceryList] = useState([]);
  const [scanState, setScanState] = useState({
    isOpen: false,
    results: null, // Structured JSON results from the OCR scan
    isScanning: false,
    scanError: null,
  });
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    fetchPantryItems();
  }, []);

  // --- Data Fetching & Mocking ---

  const fetchPantryItems = async () => {
    try {
      // Mock data for initial load and if API fails
      const mockData = [
          { id: 'p1', name: 'Milk', quantity: 2, expiration: '2025-10-10' },
          { id: 'p2', name: 'Bread', quantity: 1, expiration: '2025-10-06' },
          { id: 'p3', name: 'Cereal', quantity: 1, expiration: '2026-01-01' },
      ];
      
      let items = mockData;

      // Real API attempt (commented out for canvas environment)
      /*
      try {
        const response = await axios.get(`${API_URL}/pantry`);
        items = response.data;
      } catch (e) {
        console.warn("Could not connect to backend API for pantry items. Using mock data.");
      }
      */

      setPantryItems(items.map(item => ({
        ...item,
        daysRemaining: calculateDaysRemaining(item.expiration)
      })));
      
      // Initialize chat history with system instructions
      if (chatHistory.length === 0) {
        setChatHistory([
          {
            role: "system",
            parts: [
              {
                text: "You are the 'Smart Grocery Navigator', a helpful assistant for managing groceries. You have access to three main tools: 'pantry_list' for checking the current pantry items, 'shopping_list' for checking the current shopping list, and 'add_item' for adding a new item to the pantry. Use these tools to help the user manage their food inventory and shopping.",
              },
            ],
          },
        ]);
      }
    } catch (error) {
      console.error("Error setting up pantry items:", error);
    }
  };

  /**
   * Mocked action: Moves a specified item from the Pantry to the Grocery List.
   */
  const moveItemToGroceryList = async (item) => {
    try {
      // Mocked state update
      setPantryItems(pantryItems.filter(p => p.id !== item.id));
      setGroceryList(prev => [...prev, { id: `g${Date.now()}`, name: item.name, quantity: item.quantity }]);
      console.log(`Mocked moving ${item.name} to grocery list.`);
    } catch (error) {
      console.error("Error moving item:", error);
    }
  };

  /**
   * Mocked action: Deletes an item from the Grocery List.
   */
  const deleteGroceryItem = async (id) => {
    try {
      // Mocked state update
      setGroceryList(groceryList.filter(g => g.id !== id));
      console.log(`Mocked deleting grocery item with id: ${id}.`);
    } catch (error) {
      console.error("Error deleting grocery item:", error);
    }
  };

  /**
   * Fetches the grocery list (currently mocked on the backend).
   */
  const fetchGroceryList = async () => {
    // We rely on local state updates for now, but mock an API call
    console.log("Mocked fetching grocery list...");
  };

  // --- OCR Scan Logic (Scanning Dialog) ---

  const handleScanReceipt = (imageFile) => {
    if (!imageFile) return;

    setScanState((prev) => ({
      ...prev,
      isScanning: true,
      scanError: null,
      results: null,
    }));

    // Convert file to Base64 (required for API)
    const reader = new FileReader();
    reader.readAsDataURL(imageFile);
    reader.onloadend = async () => {
      // Mock API call response 
      const mockScanResults = {
          total: 34.55,
          items: [
              { name: "Bananas", quantity: 1, price: 3.50, expiration: "2025-10-15" },
              { name: "Coffee Beans", quantity: 1, price: 12.99, expiration: "2026-03-20" },
              { name: "Pasta Sauce", quantity: 2, price: 4.00, expiration: "2025-12-30" },
          ]
      };

      // Simulating the API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setScanState((prev) => ({
        ...prev,
        results: mockScanResults, // Using mock results
        isScanning: false,
      }));
    };
    reader.onerror = () => {
      setScanState((prev) => ({
        ...prev,
        scanError: "Error reading file.",
        isScanning: false,
      }));
    };
  };

  /**
   * Accepts the scanned items and adds them to the Pantry (Mocked).
   */
  const handleAcceptScannedItems = async () => {
    if (!scanState.results || !scanState.results.items) return;

    setScanState((prev) => ({ ...prev, isScanning: true })); 

    try {
      const itemsToAdd = scanState.results.items.map((item, index) => ({
        id: `p${Date.now()}-${index}`, // Generate unique ID for mock state
        name: item.name,
        quantity: item.quantity,
        expiration: item.expiration,
        daysRemaining: calculateDaysRemaining(item.expiration)
      }));
      
      // Mocked bulk state update
      setPantryItems(prev => [...prev, ...itemsToAdd]);
      console.log("Successfully added items to mock pantry:", itemsToAdd); 

      // Reset scan state and close dialog
      setScanState({
        isOpen: false,
        results: null,
        isScanning: false,
        scanError: null,
      });

    } catch (error) {
      console.error("Bulk add failed:", error);
      setScanState((prev) => ({
        ...prev,
        scanError: "Failed to add scanned items in bulk. See console for details.",
        isScanning: false,
      }));
    }
  };

  const handleCloseScanDialog = () => {
    setScanState({
      isOpen: false,
      results: null,
      isScanning: false,
      scanError: null,
    });
  };

  // --- Rendering Functions ---

  const renderPantryTab = () => {
    const expiringSoon = pantryItems
      .filter((item) => item.daysRemaining <= 7 && item.daysRemaining >= 0)
      .sort(
        (a, b) =>
          a.daysRemaining - b.daysRemaining
      );
    const regularItems = pantryItems.filter(
      (item) => item.daysRemaining > 7
    );

    return (
      <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
        <Typography variant="h6" color="warning.main" gutterBottom>
          <WarningIcon sx={{ verticalAlign: "bottom", mr: 1 }} />
          Expiring Soon (Next 7 Days)
        </Typography>
        <List component={Paper} elevation={3} sx={{ mb: 3 }}>
          {expiringSoon.length > 0 ? (
            expiringSoon.map((item) => (
              <ListItem
                key={item.id}
                secondaryAction={
                  <Button
                    variant="outlined"
                    color="primary"
                    size="small"
                    onClick={() => moveItemToGroceryList(item)}
                  >
                    Add to List
                  </Button>
                }
                sx={{
                  borderLeft: `5px solid ${item.daysRemaining <= 3 ? "red" : "orange"}`,
                  mb: 1,
                  borderRadius: 1,
                  bgcolor: "background.paper",
                }}
              >
                <ListItemText
                  primary={`${item.name} (${item.quantity})`}
                  secondary={`Expires in ${item.daysRemaining} days (${item.expiration})`}
                />
              </ListItem>
            ))
          ) : (
            <ListItem>
              <ListItemText secondary="No items expiring in the next 7 days. Your pantry is fresh!" />
            </ListItem>
          )}
        </List>

        <Typography variant="h6" color="text.primary" gutterBottom>
          <KitchenIcon sx={{ verticalAlign: "bottom", mr: 1 }} />
          All Pantry Items
        </Typography>
        <List component={Paper} elevation={3}>
          {regularItems.length > 0 ? (
            regularItems.map((item) => (
              <ListItem
                key={item.id}
                secondaryAction={
                  <Button
                    variant="outlined"
                    color="secondary"
                    size="small"
                    onClick={() => moveItemToGroceryList(item)}
                  >
                    Add to List
                  </Button>
                }
                sx={{ mb: 1, borderRadius: 1, bgcolor: "background.paper" }}
              >
                <ListItemText
                  primary={`${item.name} (${item.quantity})`}
                  secondary={`Expires: ${item.expiration}`}
                />
              </ListItem>
            ))
          ) : (
            <ListItem>
              <ListItemText secondary="Your pantry is empty. Use the ChatBot to add items or Scan a receipt!" />
            </ListItem>
          )}
        </List>
      </Box>
    );
  };

  const renderGroceryTab = () => (
    <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <Typography variant="h6" gutterBottom>
        <ShoppingCartIcon sx={{ verticalAlign: "bottom", mr: 1 }} />
        Shopping List
      </Typography>
      <List component={Paper} elevation={3}>
        {groceryList.length > 0 ? (
          groceryList.map((item) => (
            <ListItem
              key={item.id}
              secondaryAction={
                <Button
                  variant="contained"
                  color="error"
                  size="small"
                  onClick={() => deleteGroceryItem(item.id)}
                >
                  Remove
                </Button>
              }
              sx={{ mb: 1, borderRadius: 1, bgcolor: "background.paper" }}
            >
              <ListItemText
                primary={`${item.name} (${item.quantity})`}
                secondary="Ready to purchase"
              />
            </ListItem>
          ))
        ) : (
          <ListItem>
            <ListItemText secondary="Your shopping list is empty. Ask the ChatBot for suggestions!" />
          </ListItem>
        )}
      </List>
    </Box>
  );

  const renderDiscountTab = () => (
    <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <DiscountAnalyzer />
    </Box>
  );

  // --- Main Render ---

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        height: "100vh",
        bgcolor: "background.default",
        p: { xs: 1, md: 3 },
        gap: 3,
      }}
    >
      {/* Left Panel: Inventory/Shopping/Discounts */}
      <Paper
        elevation={6}
        sx={{
          flex: 2,
          display: "flex",
          flexDirection: "column",
          borderRadius: 2,
          minWidth: { xs: "100%", md: 400 },
          maxWidth: { xs: "100%", md: 600 },
          maxHeight: { xs: "60vh", md: "unset" } // Constrain height on mobile
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Tabs
            value={tabIndex}
            onChange={(e, newValue) => setTabIndex(newValue)}
            variant="fullWidth"
            aria-label="inventory tabs"
          >
            <Tab
              icon={<KitchenIcon />}
              label="Pantry"
              onClick={fetchPantryItems}
            />
            <Tab
              icon={<ShoppingCartIcon />}
              label="Grocery List"
              onClick={fetchGroceryList}
            />
            <Tab
              icon={<LocalOfferIcon />}
              label="Discounts"
              onClick={() => setTabIndex(2)}
            />
          </Tabs>
        </Box>
        <Box sx={{ flexGrow: 1, overflow: "hidden" }}>
          {tabIndex === 0 && renderPantryTab()}
          {tabIndex === 1 && renderGroceryTab()}
          {tabIndex === 2 && renderDiscountTab()}
        </Box>
        <Box sx={{ p: 2, borderTop: 1, borderColor: "divider" }}>
          <Button
            variant="contained"
            color="secondary"
            fullWidth
            onClick={() => setScanState({ ...scanState, isOpen: true })}
            startIcon={<VerifiedIcon />}
          >
            Scan New Receipt
          </Button>
        </Box>
      </Paper>

      {/* Right Panel: Chatbot */}
      <Paper
        elevation={6}
        sx={{
          flex: 1.5,
          display: "flex",
          flexDirection: "column",
          borderRadius: 2,
          minWidth: { xs: "100%", md: 350 },
          height: { xs: "40vh", md: "100%" }
        }}
      >
        <ChatBot
          chatHistory={chatHistory}
          setChatHistory={setChatHistory}
          // The addItemToPantry function is mocked for the chatbot interaction
          addItemToPantry={() => { console.log("ChatBot: addItemToPantry called (Mocked)"); return "Item added (Mocked)."; }}
          pantryItems={pantryItems}
          groceryList={groceryList}
        />
      </Paper>

      {/* Scan Receipt Dialog */}
      <Dialog
        open={scanState.isOpen}
        onClose={handleCloseScanDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Scan Receipt for Items</DialogTitle>
        <DialogContent dividers>
          {scanState.isScanning && (
            <Box
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              p={4}
            >
              <CircularProgress />
              <Typography variant="subtitle1" sx={{ mt: 2 }}>
                Scanning receipt with Gemini Vision...
              </Typography>
            </Box>
          )}

          {scanState.scanError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {scanState.scanError}
            </Alert>
          )}

          {!scanState.isScanning && !scanState.results && (
            <BillForm onScan={handleScanReceipt} />
          )}

          {!scanState.isScanning && scanState.results && (
            <ScanResults
              results={scanState.results.items || []}
              error={scanState.scanError}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseScanDialog} color="error">
            Cancel
          </Button>
          <Button
            onClick={handleAcceptScannedItems}
            color="success"
            variant="contained"
            disabled={
              scanState.isScanning ||
              !scanState.results ||
              !scanState.results.items ||
              scanState.results.items.length === 0
            }
          >
            Add {scanState.results?.items?.length || 0} Items to Pantry
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default App;
