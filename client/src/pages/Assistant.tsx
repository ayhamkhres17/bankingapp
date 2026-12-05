import {
  type FormEvent,
  useState,
} from "react";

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


type Message = {
  role: "user" | "assistant";
  content: string;
};


export default function Assistant() {
  const [messages, setMessages] =
    useState<Message[]>([
      {
        role: "assistant",
        content:
          "Hi! I'm your NovaBank AI Banking Assistant. You can ask me about your balance, recent transactions, or how to make a transfer.",
      },
    ]);

  const [input, setInput] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  const handleSubmit = async (
    event: FormEvent
  ) => {
    event.preventDefault();

    const text = input.trim();

    if (!text || loading) {
      return;
    }


    const userMessage: Message = {
      role: "user",
      content: text,
    };


    setMessages((current) => [
      ...current,
      userMessage,
    ]);

    setInput("");
    setError("");
    setLoading(true);


    try {
      const response = await api.post(
        "/api/assistant",
        {
          message: text,
        }
      );


      const assistantMessage: Message = {
        role: "assistant",
        content: response.data.reply,
      };


      setMessages((current) => [
        ...current,
        assistantMessage,
      ]);
    } catch (error: any) {
      setError(
        error?.response?.data?.message ||
          "The banking assistant is unavailable."
      );
    } finally {
      setLoading(false);
    }
  };


  return (
    <Box
      sx={{
        maxWidth: 800,
        margin: "40px auto",
        padding: 2,
      }}
    >
      <Typography
        variant="h4"
        gutterBottom
      >
        AI Banking Assistant
      </Typography>


      <Paper
        sx={{
          padding: 2,
          minHeight: 400,
          marginBottom: 2,
        }}
      >
        <Stack spacing={2}>
          {messages.map(
            (message, index) => (
              <Box
                key={index}
                sx={{
                  alignSelf:
                    message.role === "user"
                      ? "flex-end"
                      : "flex-start",

                  maxWidth: "75%",
                }}
              >
                <Paper
                  sx={{
                    padding: 1.5,
                  }}
                >
                  <Typography>
                    {message.content}
                  </Typography>
                </Paper>
              </Box>
            )
          )}


          {loading && (
            <CircularProgress size={24} />
          )}
        </Stack>
      </Paper>


      {error && (
        <Typography
          color="error"
          sx={{ mb: 2 }}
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
          placeholder="Ask about your account..."
          disabled={loading}
        />

        <Button
          type="submit"
          variant="contained"
          disabled={loading}
        >
          Send
        </Button>
      </Box>
    </Box>
  );
}