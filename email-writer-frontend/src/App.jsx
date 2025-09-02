import './App.css'
import { useState } from 'react'
import { Typography, TextField, Button, CircularProgress, Box, Select, FormControl, InputLabel, MenuItem, ToggleButton, ToggleButtonGroup } from '@mui/material'
import axios from 'axios'

function App() {
  const [emailContent, setEmailContent] = useState('')
  const [tone, setTone] = useState('')
  const [mode, setMode] = useState('reply')
  const [guidance, setGuidance] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatedReply, setGeneratedReply] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post('http://localhost:8080/api/email/generate', {
        emailContent,
        tone,
        mode,
        guidance
      });
      setGeneratedReply(typeof response.data === 'string' ? response.data : JSON.stringify(response.data));
    } catch (error) {
      setError('Error generating reply. Please try again.');
      console.error('Error generating reply:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box maxWidth="sm" sx={{ py: 3 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Email Generator
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <ToggleButtonGroup
          exclusive
          value={mode}
          onChange={(_, val) => val && setMode(val)}
          size="small"
        >
          <ToggleButton value="reply">Reply</ToggleButton>
          <ToggleButton value="compose">New Email</ToggleButton>
        </ToggleButtonGroup>
        <TextField
          fullWidth
          multiline
          rows={6}
          variant="outlined"
          label={mode === 'reply' ? 'Original Email Content' : 'Context for New Email'}
          value={emailContent || ""}
          onChange={(e) => setEmailContent(e.target.value)}
          size="small"
        />
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Tone (Optional)</InputLabel>
          <Select
            value={tone}
            label="Tone (Optional)"
            onChange={(e) => setTone(e.target.value)}
            size="small"
          >
            <MenuItem value="">None</MenuItem>
            <MenuItem value="professional">Professional</MenuItem>
            <MenuItem value="casual">Casual</MenuItem>
            <MenuItem value="friendly">Friendly</MenuItem>
          </Select>
        </FormControl>
        <TextField
          fullWidth
          variant="outlined"
          label="Additional Guidance (Optional)"
          value={guidance || ''}
          onChange={(e) => setGuidance(e.target.value)}
          size="small"
        />
        <Button
          variant="contained"
          color="primary"
          onClick={handleSubmit}
          disabled={!emailContent || loading}
          size="small"
        >
          {loading ? (
            <CircularProgress size={20} sx={{ color: 'white' }} />
          ) : (
            'Generate'
          )}
        </Button>
      </Box>

      {error && (
        <Typography color='error' sx={{ mb:2 }}>
          {error}
        </Typography>
      )}
        {generatedReply && (
            <Box sx={{ mt: 3}}>
            <Typography variant="h6" component="h2" gutterBottom>
              Generated Reply:
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={6}
              variant="outlined"
              value={generatedReply || ""}
              inputProps={{ readOnly: true }}
            />
            <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigator.clipboard.writeText(generatedReply)}> 
              Copy to Clipboard
            </Button>
          </Box>
        )}
      </Box>
  )
}

export default App
