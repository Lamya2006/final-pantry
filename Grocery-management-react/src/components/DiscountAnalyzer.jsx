import React, { useState, useEffect, useRef } from 'react';
import { Box, Paper, TextField, IconButton, Typography, Fab, CircularProgress } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import ChatIcon from '@mui/icons-material/Chat';
import { postChatMessage } from '../api/api'; 

// Simple component for a single chat message
const ChatMessage = ({ sender, text }) => (
    <Box 
        sx={{ 
            maxWidth: '80%', 
            p: 1.5, 
            borderRadius: sender === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0', // Bubble shape
            mb: 1,
            transition: 'all 0.3s ease-out', // Added transition for smooth message loading
            // Align based on sender
            alignSelf: sender === 'user' ? 'flex-end' : 'flex-start',
            // Use distinct color for user messages (primary.dark) and a lighter color for bot
            bgcolor: sender === 'user' ? 'primary.dark' : '#e0f7fa', // Richer color for user
            color: sender === 'user' ? 'white' : 'text.primary',
            boxShadow: '0 2px 5px rgba(0,0,0,0.15)', // Stronger shadow on bubbles
            // Basic formatting for bot responses
            '& strong': { fontWeight: 'bold', color: sender === 'user' ? 'secondary.light' : 'primary.dark' } // Highlight important words
        }}
        // Dangerously set inner HTML to handle simple bolding (**) from AI response
        dangerouslySetInnerHTML={{ __html: text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }}
    />
);


const ChatBot = ({ onListUpdate }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatBoxRef = useRef(null);
    
    // Auto-scroll effect
    useEffect(() => {
        if (isOpen && chatBoxRef.current) {
            chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

    // Initial message on open
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([{ 
                sender: 'bot', 
                text: `Hi! I'm your **Pantry Twin** Assistant. I can check your inventory or add items to your shopping list. Ask me what you can cook!` 
            }]);
        }
    }, [isOpen, messages.length]);

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isLoading) return;

        const userText = inputMessage.trim();
        setMessages(prev => [...prev, { sender: 'user', text: userText }]);
        setInputMessage('');
        setIsLoading(true);

        try {
            const result = await postChatMessage(userText);

            if (result.status === 'action_success' && result.action === 'ADD_TO_LIST') {
                // AI tool use detected
                const botResponse = result.message || `Got it! Added **${result.item}** to your list.`;
                setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
                onListUpdate(); // Trigger a data refresh in HomePage to update the list view
            } else if (result.status === 'success') {
                // Conversational response from Gemini
                setMessages(prev => [...prev, { sender: 'bot', text: result.response }]);
            } else {
                // Error handling
                setMessages(prev => [...prev, { sender: 'bot', text: `An error occurred: ${result.message}` }]);
            }
        } catch (e) {
            console.error("Chatbot API Error:", e);
            setMessages(prev => [...prev, { sender: 'bot', text: "Sorry, I can't connect to the server right now." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        // POSITIONING: This Box is fixed to the bottom right corner
        <Box 
            sx={{ 
                position: 'fixed', 
                bottom: { xs: 20, md: 50 }, // Responsive positioning
                right: { xs: 20, md: 50 }, // Responsive positioning
                zIndex: 1000 // Ensure it sits above other content
            }}
        >
            {/* Chat Window */}
            {isOpen && (
                <Paper 
                    elevation={15} // Deeper shadow
                    sx={{ 
                        width: 320, 
                        height: 400, 
                        display: 'flex', 
                        flexDirection: 'column', 
                        overflow: 'hidden', 
                        mb: 2,
                        borderRadius: '20px', // More rounded
                        border: '2px solid',
                        borderColor: 'primary.main', // Strong border for emphasis
                        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)' // Deeper window shadow
                    }}
                >
                    <Box 
                        sx={{ 
                            p: 1.5, 
                            bgcolor: 'primary.dark', // Richer header color
                            color: 'white', 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center' 
                        }}
                    >
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Pantry Twin AI</Typography>
                        <IconButton size="small" onClick={() => setIsOpen(false)} sx={{ color: 'white', '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.2)' } }}>
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    <Box ref={chatBoxRef} sx={{ flexGrow: 1, p: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', bgcolor: '#fbfcfd' }}> {/* Very light chat background */}
                        {messages.map((msg, index) => (
                            <ChatMessage key={index} sender={msg.sender} text={msg.text} />
                        ))}
                        {isLoading && (
                            <Box sx={{ alignSelf: 'flex-start', p: 1, pl: 1.5, borderRadius: '12px 12px 12px 0', bgcolor: '#e0f7fa' }}>
                                <CircularProgress size={16} color="primary" />
                            </Box>
                        )}
                    </Box>

                    <Box sx={{ display: 'flex', p: 1, borderTop: '1px solid', borderColor: 'grey.300', bgcolor: 'white' }}>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Ask me anything..."
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                            disabled={isLoading}
                            variant="outlined"
                            sx={{ mr: 1, '& .MuiOutlinedInput-root': { borderRadius: '25px', bgcolor: '#f5f5f5' } }} // Rounded and light input field
                        />
                        <IconButton 
                            color="primary" 
                            onClick={handleSendMessage} 
                            disabled={!inputMessage.trim() || isLoading}
                            sx={{ 
                                bgcolor: 'primary.main', 
                                color: 'white',
                                '&:hover': { 
                                    bgcolor: 'primary.dark',
                                    transform: 'scale(1.05)' // Subtle grow effect
                                },
                                transition: 'transform 0.2s',
                                boxShadow: '0 3px 8px rgba(0, 0, 0, 0.2)'
                            }}
                        >
                            <SendIcon />
                        </IconButton>
                    </Box>
                </Paper>
            )}

            {/* Floating Chat Button */}
            <Fab 
                color={isOpen ? 'error' : 'primary'} 
                onClick={() => setIsOpen(!isOpen)}
                aria-label="chat toggle"
                elevation={10}
                sx={{ 
                    boxShadow: '0 5px 15px rgba(0, 0, 0, 0.4)',
                    transition: 'transform 0.3s',
                    '&:hover': {
                        transform: 'scale(1.1)' // Stronger hover effect
                    }
                }}
            >
                {isOpen ? <CloseIcon /> : <ChatIcon />}
            </Fab>
        </Box>
    );
};

export default ChatBot;
