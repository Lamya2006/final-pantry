import React, { useState } from 'react';
import { Box, Button, Typography, Paper } from '@mui/material';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import SendIcon from '@mui/icons-material/Send';
import { scanReceiptImage } from '../../api/api';

const BillForm = ({ onScanComplete, isLoading }) => {
    const [selectedFile, setSelectedFile] = useState(null);

    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            setSelectedFile(file);
        }
    };

    const handleScan = async () => {
        if (!selectedFile) return;

        // Notify parent (HomePage) that the scan is starting
        isLoading(true); 

        try {
            // NOTE: The scanReceiptImage function is currently mocked. 
            // In a real scenario, you'd send the 'selectedFile' here.
            const scannedItems = await scanReceiptImage(selectedFile);
            
            // Pass the resulting items up to HomePage
            onScanComplete(scannedItems); 

        } catch (error) {
            console.error("Receipt scan failed:", error);
            onScanComplete(null); 
        } finally {
            isLoading(false);
        }
    };

    return (
        // Enhanced Paper style: darker background, deeper shadow, and rounded corners
        <Paper 
            elevation={6} 
            sx={{ 
                p: 4, 
                mb: 4, 
                borderRadius: '20px', 
                bgcolor: '#f5f7fa', // Light, slightly off-white background
                border: '1px solid #e0e0e0', // Subtle border
                boxShadow: '0 8px 16px rgba(0, 0, 0, 0.1)'
            }}
        >
            <Typography 
                variant="h5" 
                gutterBottom 
                sx={{ 
                    fontWeight: 'bold', 
                    color: 'primary.dark', // Use a stronger primary color
                    mb: 3
                }}
            >
                1. Upload Receipt Image
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                
                {/* File Upload Input */}
                <input
                    accept="image/*"
                    style={{ display: 'none' }}
                    id="receipt-file-upload"
                    type="file"
                    onChange={handleFileChange}
                />
                <label htmlFor="receipt-file-upload">
                    {/* Enhanced Outlined Button */}
                    <Button 
                        variant="outlined" 
                        component="span" 
                        fullWidth
                        startIcon={<FileUploadIcon />}
                        sx={{ 
                            py: 1.8, // Taller button
                            borderColor: 'primary.main',
                            color: 'primary.main',
                            '&:hover': {
                                bgcolor: 'primary.light', // Hover effect
                                color: 'white'
                            },
                            borderRadius: '12px',
                            fontWeight: '600'
                        }}
                    >
                        {selectedFile ? selectedFile.name : 'Choose Receipt Image'}
                    </Button>
                </label>

                {/* Scan Button */}
                <Button 
                    variant="contained" 
                    color="success" 
                    onClick={handleScan} 
                    disabled={!selectedFile || isLoading}
                    startIcon={<SendIcon />}
                    sx={{ 
                        py: 1.8, 
                        fontWeight: 'bold', 
                        fontSize: '1.1rem',
                        borderRadius: '12px',
                        boxShadow: '0 4px 10px rgba(76, 175, 80, 0.4)' // Green shadow
                    }}
                >
                    2. Start OCR Scan
                </Button>
                
            </Box>
        </Paper>
    );
};

export default BillForm;
