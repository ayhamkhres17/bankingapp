import {
  useEffect,
  useState,
} from "react";

import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import api from "../api/api";
import AuthLayout from "../components/AuthLayout";

export default function VerifyPage() {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [code, setCode] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  useEffect(() => {
    const verificationEmail =
      sessionStorage.getItem(
        "verificationEmail"
      );

    if (!verificationEmail) {
      navigate("/register");
      return;
    }

    setEmail(verificationEmail);
  }, [navigate]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    if (!/^\d{6}$/.test(code)) {
      setError(
        "Verification code must contain exactly 6 digits"
      );

      return;
    }

    setLoading(true);

    try {
      const response = await api.post(
        "/api/auth/verify",
        {
          email,
          code,
        }
      );

      localStorage.setItem(
        "token",
        response.data.token
      );

      sessionStorage.removeItem(
        "verificationEmail"
      );

      navigate("/dashboard");
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Verification failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your account"
      subtitle="Enter the 6-digit security code we sent to your email."
    >
      <Typography
        color="text.secondary"
        sx={{ mb: 1 }}
      >
        Verification email
      </Typography>

      <Typography
        fontWeight={700}
        sx={{ mb: 3 }}
      >
        {email}
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
        >
          {error}
        </Alert>
      )}

      <Box
        component="form"
        onSubmit={handleSubmit}
      >
        <Stack spacing={3}>
          <TextField
            label="6-digit code"
            required
            fullWidth
            value={code}
            onChange={(event) => {
              const value =
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6);

              setCode(value);
            }}
            slotProps={{
              htmlInput: {
                inputMode: "numeric",
                maxLength: 6,
                style: {
                  fontSize: "24px",
                  letterSpacing: "8px",
                  textAlign: "center",
                },
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={
              loading ||
              code.length !== 6
            }
          >
            {loading
              ? "Verifying..."
              : "Verify Account"}
          </Button>
        </Stack>
      </Box>
    </AuthLayout>
  );
}