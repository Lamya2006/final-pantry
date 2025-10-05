import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Grid, Button, Alert, CircularProgress, Paper } from '@mui/material';
import PantryTracker from '../components/PantryTracker';
import CarbonAnalyzer from '../components/CarbonAnalyzer';
import DiscountAnalyzer from '../components/DiscountAnalyzer';
import ChatBot from '../components/ChatBot';
import BillForm from '../components/components/Scanning/BillForm';
import ScanResults from '../components/components/Scanning/ScanResults';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import VerifiedIcon from '@mui/icons-material/Verified';
import { fetchPantryData, fetchSmartList, addScannedItemsToPantry } from '../api/api';

const HomePage = () => {
    // --- State Management ---
    const [pantry, setPantry] = useState([]);
    const [groceryList, setGroceryList] = useState([]);
    const [scannedItems, setScannedItems] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isScanning, setIsScanning] = useState(false);
    const [isAddingScanned, setIsAddingScanned] = useState(false);
    const [error, setError] = useState(null);
    const [ecoPoints, setEcoPoints] = useState(500); // Mock Eco Points

    // --- Data Fetching Logic (Centralized) ---
    const loadData = useCallback(async () => {
        setError(null);
        setIsLoading(true);
        try {
            const [pantryData, smartListData] = await Promise.all([
                fetchPantryData(),
                fetchSmartList(),
            ]);
            setPantry(pantryData);
            setGroceryList(smartListData);
        } catch (err) {
            setError("Failed to load core data from the backend.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);


    // --- OCR Integration Handlers ---
    
    // 1. Receives data from BillForm after the OCR mock scan
    const handleScanComplete = (items) => {
        setScannedItems(items);
    };

    // 2. Confirms items and adds them to the pantry via API
    const handleConfirmAdd = async (items) => {
        setIsAddingScanned(true);
        setError(null);
        try {
            const result = await addScannedItemsToPantry(items);
            if (result.status === 'success') {
                setScannedItems(null); // Clear the scanned data display
                loadData(); // Reload pantry and list to show new items
                setEcoPoints(prev => prev + 10); // Reward eco points for paperless receipt
            } else {
                setError(result.message || "Error adding items to pantry.");
            }
        } catch (err) {
            setError("Network error while confirming items.");
        } finally {
            setIsAddingScanned(false);
        }
    };
    
    // Placeholder for Waste Minimizer (TODO: Implement Modal)
    const triggerWasteMinimizer = () => {
        alert("Waste Minimizer Triggered! This will open a modal for expiring items.");
    };

    // --- Render ---
    
    if (isLoading && !isScanning) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Typography variant="h3" gutterBottom align="center">
                Smart Grocery Navigator
            </Typography>
            
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Eco Points Display */}
            <Paper elevation={3} sx={{ 
                mb: 4, p: 2, 
                bgcolor: 'success.main', 
                color: 'white', 
                textAlign: 'center',
                borderRadius: '16px'
            }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <VerifiedIcon sx={{ mr: 1, fontSize: 30 }} />
                    <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                        Eco Points: {ecoPoints}
                    </Typography>
                </Box>
            </Paper>

            <Grid container spacing={4}>
                {/* LEFT COLUMN: OCR and Pantry Tracking (6/12 width) */}
                <Grid item xs={12} md={6}>
                    <Grid container spacing={4}>
                        <Grid item xs={12}>
                            {/* Bill OCR Scanner */}
                            <BillForm 
                                onScanComplete={handleScanComplete}
                                isLoading={isScanning}
                                setIsLoading={setIsScanning} // Pass state setter for loading
                            />
                        </Grid>

                        {/* Display Scanned Results or Pantry Tracker */}
                        <Grid item xs={12}>
                            {scannedItems ? (
                                <ScanResults 
                                    items={scannedItems} 
                                    onConfirmAdd={handleConfirmAdd} 
                                    isAdding={isAddingScanned}
                                />
                            ) : (
                                <PantryTracker 
                                    pantry={pantry} 
                                    isLoading={isLoading} 
                                />
                            )}
                        </Grid>
                        
                    </Grid>
                </Grid>

                {/* RIGHT COLUMN: Analyzers and Shopping List (6/12 width) */}
                <Grid item xs={12} md={6}>
                    <Grid container spacing={4}>
                        <Grid item xs={12}>
                            {/* Shopping List Card */}
                            <Paper elevation={3} sx={{ p: 3, borderRadius: '16px', bgcolor: 'background.paper', mb: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, pb: 1, borderBottom: '2px solid', borderColor: 'secondary.main' }}>
                                    <ShoppingCartIcon color="secondary" sx={{ mr: 1 }} />
                                    <Typography variant="h6" color="secondary" sx={{ fontWeight: 'bold' }}>Smart Shopping List ({groceryList.length})</Typography>
                                </Box>
                                
                                {groceryList.length === 0 ? (
                                    <Alert severity="info">Your list is clear!</Alert>
                                ) : (
                                    <List dense sx={{ maxHeight: 200, overflowY: 'auto' }}>
                                        {groceryList.map((item, index) => (
                                            <ListItem key={index} divider>
                                                <ListItemText primary={item} />
                                            </ListItem>
                                        ))}
                                    </List>
                                )}
                            </Paper>
                        </Grid>
                        
                        <Grid item xs={12}>
                            <CarbonAnalyzer />
                        </Grid>
                        
                        <Grid item xs={12}>
                            <DiscountAnalyzer />
                        </Grid>
                    </Grid>
                </Grid>
            </Grid>

            {/* Checkout Button */}
            <Box sx={{ mt: 5, textAlign: 'center' }}>
                <Button 
                    variant="contained" 
                    color="error" 
                    onClick={triggerWasteMinimizer} 
                    size="large"
                    sx={{ py: 2, fontSize: '1.2rem', fontWeight: 'bold', borderRadius: '12px' }}
                >
                    Proceed to Checkout (Check Waste & Safety)
                </Button>
            </Box>
            
            {/* Floating Chatbot */}
            <ChatBot onListUpdate={loadData} />
            
        </Box>
    );
};

export default HomePage;
