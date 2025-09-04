import React, { useState } from "react";
import { TextField, Button, Box, Typography, Grid, Paper } from "@mui/material";
import { createShortUrls } from "../services/api";

export default function ShortenerPage() {
  const [inputs, setInputs] = useState([{ url: "", validity: 30, shortcode: "" }]);
  const [results, setResults] = useState([]);

  const addRow = () => {
    if (inputs.length < 5) setInputs([...inputs, { url: "", validity: 30, shortcode: "" }]);
  };

  const handleChange = (index, field, value) => {
    const newInputs = [...inputs];
    newInputs[index][field] = value;
    setInputs(newInputs);
  };

  const validateUrl = (url) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async () => {
    const validInputs = inputs.filter(i => validateUrl(i.url));
    const promises = validInputs.map(i => createShortUrls(i));
    const data = await Promise.all(promises);
    setResults(data);
  };

  return (
    <Box p={3}>
      <Typography variant="h4" mb={2}>URL Shortener</Typography>
      {inputs.map((inp, i) => (
        <Paper key={i} sx={{ p: 2, mb: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Original URL"
                fullWidth
                value={inp.url}
                onChange={(e) => handleChange(i, "url", e.target.value)}
              />
            </Grid>
            <Grid item xs={3}>
              <TextField
                label="Validity (min)"
                type="number"
                fullWidth
                value={inp.validity}
                onChange={(e) => handleChange(i, "validity", Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={3}>
              <TextField
                label="Custom Shortcode"
                fullWidth
                value={inp.shortcode}
                onChange={(e) => handleChange(i, "shortcode", e.target.value)}
              />
            </Grid>
          </Grid>
        </Paper>
      ))}
      <Button variant="outlined" onClick={addRow} disabled={inputs.length >= 5}>+ Add More</Button>
      <Button variant="contained" onClick={handleSubmit} sx={{ ml: 2 }}>Shorten</Button>

      {results.map((r, idx) => (
        <Box key={idx} mt={2}>
          <Typography variant="body1">Short Link: <a href={r.shortLink} target="_blank">{r.shortLink}</a></Typography>
          <Typography variant="body2">Expiry: {new Date(r.expiry).toLocaleString()}</Typography>
        </Box>
      ))}
    </Box>
  );
}
