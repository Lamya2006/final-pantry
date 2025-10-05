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
        <Paper elevation={3} sx={{ p: 3, mb: 4, borderRadius: '16px', bgcolor: 'background.paper' }}>
            <Typography variant="h6" gutterBottom>1. Upload Receipt Image</Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                
                {/* File Upload Input */}
                <input
                    accept="image/*"
                    style={{ display: 'none' }}
                    id="receipt-file-upload"
                    type="file"
                    onChange={handleFileChange}
                />
                <label htmlFor="receipt-file-upload">
                    <Button 
                        variant="outlined" 
                        component="span" 
                        fullWidth
                        startIcon={<FileUploadIcon />}
                        sx={{ py: 1.5 }}
                    >
                        {selectedFile ? selectedFile.name : 'Choose File'}
                    </Button>
                </label>

                {/* Scan Button */}
                <Button 
                    variant="contained" 
                    color="success" 
                    onClick={handleScan} 
                    disabled={!selectedFile || isLoading}
                    startIcon={<SendIcon />}
                    sx={{ py: 1.5, fontWeight: 'bold' }}
                >
                    2. Start OCR Scan
                </Button>
                
            </Box>
        </Paper>
    );
};

export default BillForm;
