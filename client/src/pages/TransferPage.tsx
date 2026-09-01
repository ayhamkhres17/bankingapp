import { useState } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ArrowBack,
  Send,
} from "@mui/icons-material";

import api from "../api/api";
import AppHeader from "../components/AppHeader";

export default function TransferPage() {
  const navigate = useNavigate();

  const [recipientEmail, setRecipientEmail] =
    useState("");

  const [amount, setAmount] =
    useState("");

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (
      !Number.isInteger(numericAmount) ||
      numericAmount <= 0
    ) {
      setError(
        "Amount must be a positive whole number"
      );

      return;
    }

    setLoading(true);

    try {
      const response = await api.post(
        "/api/transfers",
        {
          recipientEmail,
          amount: numericAmount,
        }
      );

      setSuccess(
        response.data.message ||
          "Transfer completed successfully"
      );

      setRecipientEmail("");
      setAmount("");

      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
    } catch (error: any) {
      if (
        error.response?.status === 401
      ) {
        localStorage.removeItem(
          "token"
        );

        navigate("/login");
        return;
      }

      setError(
        error.response?.data?.message ||
          "Transfer failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor:
          "background.default",
      }}
    >
      <AppHeader
        onLogout={handleLogout}
      />

      <Container
        maxWidth="sm"
        sx={{ py: 5 }}
      >
        <Button
          startIcon={<ArrowBack />}
          onClick={() =>
            navigate("/dashboard")
          }
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Card>
          <CardContent
            sx={{
              p: {
                xs: 3,
                sm: 5,
              },
            }}
          >
            <Box sx={{ mb: 4 }}>
              <Typography
                variant="h4"
                gutterBottom
              >
                Transfer Money
              </Typography>

              <Typography
                color="text.secondary"
              >
                Send money securely to
                another verified NovaBank
                customer.
              </Typography>
            </Box>

            {error && (
              <Alert
                severity="error"
                sx={{ mb: 3 }}
              >
                {error}
              </Alert>
            )}

            {success && (
              <Alert
                severity="success"
                sx={{ mb: 3 }}
              >
                {success}
              </Alert>
            )}

            <Box
              component="form"
              onSubmit={handleSubmit}
            >
              <Stack spacing={3}>
                <TextField
                  label="Recipient email"
                  type="email"
                  fullWidth
                  required
                  value={recipientEmail}
                  onChange={(event) =>
                    setRecipientEmail(
                      event.target.value
                    )
                  }
                  helperText="The recipient must have a verified NovaBank account"
                />

                <TextField
                  label="Amount"
                  type="number"
                  fullWidth
                  required
                  value={amount}
                  onChange={(event) =>
                    setAmount(
                      event.target.value
                    )
                  }
                  slotProps={{
                    htmlInput: {
                      min: 1,
                      step: 1,
                    },
                  }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={<Send />}
                  disabled={loading}
                >
                  {loading
                    ? "Processing transfer..."
                    : "Send Money"}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}