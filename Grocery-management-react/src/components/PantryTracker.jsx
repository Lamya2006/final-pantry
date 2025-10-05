import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Grid, Button, Divider, Alert, CircularProgress } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReceiptIcon from '@mui/icons-material/Receipt';
import { fetchPantryData, addScannedItemsToPantry } from '../../api/api';
import ScanResults from './Scanning/ScanResults'; // Component to handle file upload

// --- Internal Component for displaying a single item ---
const InventoryItem = ({ item }) => {
    const isExpired = item.days_left < 0;
    const isExpiringSoon = item.days_left >= 0 && item.days_left <= 7;

    let statusText = '';
    let statusColor = 'text.secondary';

    if (isExpired) {
        statusText = 'EXPIRED';
        statusColor = 'error.main';
    } else if (isExpiringSoon) {
        statusText = `Expires in ${item.days_left} days`;
        statusColor = 'warning.main';
    } else {
        statusText = `Expires: ${item.expiry_date}`;
    }

    return (
        <Paper 
            elevation={isExpired ? 4 : 2} 
            sx={{ 
                p: 2, 
                mb: 1.5, 
                borderRadius: '12px', 
                borderLeft: `5px solid ${isExpired ? '#d32f2f' : (isExpiringSoon ? '#ffa000' : '#4caf50')}`,
                transition: 'box-shadow 0.3s',
                '&:hover': {
                    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)'
                }
            }}
        >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body1" fontWeight="bold">{item.name} ({item.quantity})</Typography>
                <Typography variant="caption" sx={{ color: statusColor, fontWeight: 'medium' }}>
                    {statusText}
                </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Category: {item.category}
            </Typography>
        </Paper>
    );
};


// --- Main Pantry View Component ---
const PantryView = ({ onDataChange }) => {
    const [pantryData, setPantryData] = useState([]);
    const [isLoadingPantry, setIsLoadingPantry] = useState(false);
    const [scannedItems, setScannedItems] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [isAddingItems, setIsAddingItems] = useState(false);
    const [error, setError] = useState('');

    const loadPantryData = async () => {
        setIsLoadingPantry(true);
        const data = await fetchPantryData();
        setPantryData(data);
        setIsLoadingPantry(false);
    };

    useEffect(() => {
        loadPantryData();
    }, []);

    const handleScanComplete = (items) => {
        setScannedItems(items);
        // Automatically scroll to the results section after scan
        if (items && items.length > 0) {
            document.getElementById('scan-results-section')?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleAddItems = async () => {
        if (!scannedItems || scannedItems.length === 0) return;
        
        setIsAddingItems(true);
        setError('');
        
        // Call API to add items to the mock pantry
        const result = await addScannedItemsToPantry(scannedItems);
        
        if (result.status === 'success') {
            setScannedItems(null); // Clear scan results
            loadPantryData(); // Refresh pantry view
            onDataChange(); // Notify parent (HomePage) to refresh other views (e.g., list)
        } else {
            setError(result.message);
        }
        setIsAddingItems(false);
    };

    const expiringSoon = pantryData.filter(item => item.days_left >= 0 && item.days_left <= 7).sort((a, b) => a.days_left - b.days_left);
    const allOtherItems = pantryData.filter(item => item.days_left > 7 || item.days_left < 0).sort((a, b) => b.days_left - a.days_left);
    const expiredItems = pantryData.filter(item => item.days_left < 0);

    return (
        // The main container now ensures it fills the available space
        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: '95%', margin: '0 auto', bgcolor: '#fbfbfb', minHeight: '100vh' }}>
            
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: 'primary.dark', mb: 3 }}>
                <ReceiptIcon sx={{ mr: 1 }} /> Pantry Inventory & Receipt Scan
            </Typography>

            {isLoadingPantry && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                    <CircularProgress color="primary" />
                </Box>
            )}

            {/* --- 1. Scan Receipt Section --- */}
            <Paper elevation={6} sx={{ p: 3, mb: 4, borderRadius: '16px', border: '1px solid #e0e0e0', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}>
                <Typography variant="h6" fontWeight="bold" color="primary.main" gutterBottom>
                    Scan New Receipt
                </Typography>
                <ScanResults onScanComplete={handleScanComplete} isLoading={setIsScanning} />
            </Paper>


            {/* --- 2. Scan Results Display --- */}
            {scannedItems && (
                <Paper id="scan-results-section" elevation={8} sx={{ p: 4, mb: 4, borderRadius: '16px', bgcolor: '#fff3e0', border: '2px dashed #ff9800' }}>
                    <Typography variant="h5" fontWeight="bold" color="text.primary" gutterBottom>
                        <ReceiptIcon sx={{ mr: 1, color: '#ff9800' }} /> Scanned Items Ready to Add
                    </Typography>
                    
                    <Divider sx={{ mb: 2 }} />

                    <Grid container spacing={2}>
                        {scannedItems.map((item, index) => (
                            <Grid item xs={12} sm={6} md={4} key={index}>
                                <Paper sx={{ p: 2, bgcolor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                    <Typography variant="body1" fontWeight="medium">{item.name}</Typography>
                                    <Typography variant="body2" color="success.main">${item.price ? item.price.toFixed(2) : 'N/A'}</Typography>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>

                    <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                        <Button 
                            variant="contained" 
                            color="primary" 
                            onClick={handleAddItems}
                            disabled={isAddingItems}
                            startIcon={isAddingItems ? <CircularProgress size={20} color="inherit" /> : <CheckCircleIcon />}
                            sx={{ fontWeight: 'bold' }}
                        >
                            {isAddingItems ? 'Adding...' : `Add ${scannedItems.length} Items to Pantry`}
                        </Button>
                        <Button variant="outlined" color="error" onClick={() => setScannedItems(null)}>
                            Cancel
                        </Button>
                    </Box>
                    
                    {error && <Alert severity="error" sx={{ mt: 2 }}>Error adding items: {error}</Alert>}
                </Paper>
            )}

            {/* --- 3. Inventory Display --- */}
            <Box sx={{ mt: 5 }}>
                
                {/* Expired Items Alert */}
                {expiredItems.length > 0 && (
                    <Alert severity="error" icon={<WarningIcon />} sx={{ mb: 3, borderRadius: '12px' }}>
                        <Typography fontWeight="bold">{expiredItems.length} Item(s) are EXPIRED and should be discarded.</Typography>
                    </Alert>
                )}
                
                {/* Expiring Soon Section */}
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'warning.dark', mt: 3, mb: 2 }}>
                    <WarningIcon sx={{ mr: 1, color: 'warning.main' }} /> Expiring Soon (Next 7 Days - {expiringSoon.length})
                </Typography>
                <Grid container spacing={2}>
                    {expiringSoon.map(item => (
                        <Grid item xs={12} sm={6} md={4} key={item.id}>
                            <InventoryItem item={item} />
                        </Grid>
                    ))}
                </Grid>

                <Divider sx={{ my: 4 }} />

                {/* All Other Items Section */}
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.secondary', mb: 2 }}>
                    All Other Pantry Items ({allOtherItems.length})
                </Typography>
                <Grid container spacing={2}>
                    {allOtherItems.map(item => (
                        <Grid item xs={12} sm={6} md={4} key={item.id}>
                            <InventoryItem item={item} />
                        </Grid>
                    ))}
                </Grid>
            </Box>

        </Box>
    );
};

export default PantryView;
