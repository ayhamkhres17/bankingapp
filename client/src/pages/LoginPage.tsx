import { useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router";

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

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post(
        "/api/auth/login",
        {
          email,
          password,
        }
      );

      const token =
        response.data.token;

      localStorage.setItem(
        "token",
        token
      );

      navigate("/dashboard");
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your accounts and manage your money."
    >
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
            label="Email address"
            type="email"
            required
            fullWidth
            autoComplete="email"
            value={email}
            onChange={(event) =>
              setEmail(
                event.target.value
              )
            }
          />

          <TextField
            label="Password"
            type="password"
            required
            fullWidth
            autoComplete="current-password"
            value={password}
            onChange={(event) =>
              setPassword(
                event.target.value
              )
            }
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : "Sign In"}
          </Button>
        </Stack>
      </Box>

      <Typography
        align="center"
        color="text.secondary"
        sx={{ mt: 3 }}
      >
        Don't have an account?{" "}
        <Link to="/register">
          Create account
        </Link>
      </Typography>
    </AuthLayout>
  );
}