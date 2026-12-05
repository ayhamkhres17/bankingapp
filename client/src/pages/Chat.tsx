import { type FormEvent, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import api from "../api/api";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! I'm the NovaBank assistant. How can I help you?",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const text = input.trim();

    if (!text || loading) {
      return;
    }

    const userMessage: ChatMessage = {
      role: "user",
      content: text,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/api/chat", {
        messages: updatedMessages.slice(-12),
      });

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: response.data.reply,
      };

      setMessages((current) => [
        ...current,
        assistantMessage,
      ]);
    } catch {
      setError("The digital assistant is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        maxWidth: 800,
        mx: "auto",
        p: 3,
      }}
    >
      <Typography variant="h4" gutterBottom>
        Digital Customer Service
      </Typography>

      <Paper
        elevation={2}
        sx={{
          p: 2,
          minHeight: 450,
          maxHeight: 550,
          overflowY: "auto",
          mb: 2,
        }}
      >
        <Stack spacing={2}>
          {messages.map((message, index) => (
            <Box
              key={index}
              sx={{
                alignSelf:
                  message.role === "user"
                    ? "flex-end"
                    : "flex-start",
                maxWidth: "75%",
                p: 1.5,
                borderRadius: 2,
                bgcolor:
                  message.role === "user"
                    ? "primary.main"
                    : "grey.100",
                color:
                  message.role === "user"
                    ? "primary.contrastText"
                    : "text.primary",
              }}
            >
              <Typography>
                {message.content}
              </Typography>
            </Box>
          ))}

          {loading && (
            <Box>
              <CircularProgress size={24} />
            </Box>
          )}
        </Stack>
      </Paper>

      {error && (
        <Typography
          color="error"
          sx={{ mb: 1 }}
        >
          {error}
        </Typography>
      )}

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: "flex",
          gap: 1,
        }}
      >
        <TextField
          fullWidth
          value={input}
          onChange={(event) =>
            setInput(event.target.value)
          }
          placeholder="Ask NovaBank..."
          disabled={loading}
        />

        <Button
          type="submit"
          variant="contained"
          disabled={loading || !input.trim()}
        >
          Send
        </Button>
      </Box>
    </Box>
  );
}