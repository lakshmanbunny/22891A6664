import React, { useEffect, useState } from "react";
import { getUrls } from "../services/api";
import { Typography, Box, Table, TableHead, TableRow, TableCell, TableBody, Paper } from "@mui/material";

export default function StatisticsPage() {
  const [urls, setUrls] = useState([]);

  useEffect(() => {
    (async () => {
      const data = await getUrls();
      setUrls(data);
    })();
  }, []);

  return (
    <Box p={3}>
      <Typography variant="h4" mb={2}>Statistics</Typography>
      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Short Link</TableCell>
              <TableCell>Original URL</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Expiry</TableCell>
              <TableCell>Clicks</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {urls.map((u) => (
              <TableRow key={u.shortCode}>
                <TableCell><a href={u.shortLink} target="_blank">{u.shortLink}</a></TableCell>
                <TableCell>{u.originalUrl}</TableCell>
                <TableCell>{new Date(u.createdAt).toLocaleString()}</TableCell>
                <TableCell>{new Date(u.expiresAt).toLocaleString()}</TableCell>
                <TableCell>{u.clickCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
