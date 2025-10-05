import React, { useState } from 'react';
import { Box, Typography, Paper, TextField, Button, Alert, Grid, Divider } from '@mui/material';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';

const CarbonAnalyzer = () => {
    const [recipeText, setRecipeText] = useState('');
    const [carbonScore, setCarbonScore] = useState(null);
    const [suggestion, setSuggestion] = useState('');

    const handleAnalyze = () => {
        if (!recipeText) {
            setCarbonScore(null);
            setSuggestion('');
            return;
        }

        // --- Mock Analysis Logic ---
        const lowerRecipe = recipeText.toLowerCase();
        let score = 0;
        let suggestionText = "This looks like a great, low-carbon option!";

        if (lowerRecipe.includes('beef') || lowerRecipe.includes('lamb')) {
            score = 8;
            suggestionText = "High carbon warning! Consider substituting beef with chicken or lentils to reduce your footprint by up to 70%.";
        } else if (lowerRecipe.includes('pork') || lowerRecipe.includes('cheese')) {
            score = 5;
            suggestionText = "Moderate carbon. Try reducing the dairy or pork portion and adding more vegetables.";
        } else if (lowerRecipe.includes('chicken') || lowerRecipe.includes('fish')) {
            score = 3;
            suggestionText = "Good choice! Meat is included but in a moderate range.";
        } else {
            score = 1;
        }
        
        setCarbonScore(score);
        setSuggestion(suggestionText);
    };

    const getScoreColor = (score) => {
        if (score > 6) return 'error.main'; // Red for high
        if (score > 3) return 'warning.main'; // Orange for moderate
        return 'success.main'; // Green for low
    };

    const getScoreBgColor = (score) => {
        if (score > 6) return '#ffebee';
        if (score > 3) return '#fffde7';
        return '#e8f5e9';
    };

    return (
        <Paper 
            elevation={6} 
            sx={{ 
                p: 4, 
                borderRadius: '20px', 
                bgcolor: '#f5fff5', // Very light green base
                boxShadow: '0 8px 16px rgba(0, 0, 0, 0.1)'
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, pb: 1, borderBottom: '3px solid', borderColor: 'success.main' }}>
                <LocalFloristIcon color="success" sx={{ mr: 1, fontSize: '1.8rem' }} />
                <Typography variant="h5" color="success.dark" sx={{ fontWeight: 'bold' }}>Carbon Analyzer</Typography>
            </Box>

            <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                Paste a recipe or list of ingredients to instantly analyze its environmental footprint.
            </Typography>

            <Grid container spacing={3}>
                <Grid item xs={12}>
                    <TextField
                        fullWidth
                        multiline
                        rows={5}
                        label="Enter Recipe Ingredients"
                        value={recipeText}
                        onChange={(e) => setRecipeText(e.target.value)}
                        variant="outlined"
                        sx={{ 
                            '& .MuiOutlinedInput-root': { 
                                borderRadius: '12px',
                                bgcolor: 'white' // White background for the input field
                            } 
                        }}
                    />
                </Grid>
                <Grid item xs={12}>
                    <Button 
                        variant="contained" 
                        color="success" 
                        fullWidth
                        onClick={handleAnalyze} 
                        sx={{ 
                            py: 1.8, 
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            borderRadius: '12px',
                            boxShadow: '0 4px 10px rgba(76, 175, 80, 0.4)'
                        }}
                    >
                        Analyze Recipe Footprint
                    </Button>
                </Grid>
            </Grid>

            {carbonScore !== null && (
                <Box 
                    sx={{ 
                        mt: 4, 
                        p: 3, 
                        border: '3px solid', 
                        borderColor: getScoreColor(carbonScore), 
                        borderRadius: '16px', 
                        bgcolor: getScoreBgColor(carbonScore), // Dynamic background based on score
                        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)'
                    }}
                >
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: getScoreColor(carbonScore), mb: 1 }}>
                        Carbon Score: {carbonScore}/10
                    </Typography>
                    <Divider sx={{ my: 1, borderColor: getScoreColor(carbonScore) }} />
                    <Typography variant="body1" sx={{ mt: 1 }}>{suggestion}</Typography>
                </Box>
            )}
        </Paper>
    );
};

export default CarbonAnalyzer;
