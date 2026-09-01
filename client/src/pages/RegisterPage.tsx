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

export default function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] =
    useState(false);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await api.post(
        "/api/auth/register",
        {
          email,
          phone,
          password,
        }
      );

      sessionStorage.setItem(
        "verificationEmail",
        email
      );

      navigate("/verify");
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join NovaBank and start managing your money securely."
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
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
          />

          <TextField
            label="Phone number"
            type="tel"
            required
            fullWidth
            placeholder="+972501234567"
            value={phone}
            onChange={(event) =>
              setPhone(event.target.value)
            }
            helperText="Use international format"
          />

          <TextField
            label="Password"
            type="password"
            required
            fullWidth
            value={password}
            onChange={(event) =>
              setPassword(
                event.target.value
              )
            }
            helperText="Minimum 8 characters"
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
          >
            {loading
              ? "Creating account..."
              : "Create Account"}
          </Button>
        </Stack>
      </Box>

      <Typography
        align="center"
        color="text.secondary"
        sx={{ mt: 3 }}
      >
        Already have an account?{" "}
        <Link to="/login">
          Sign in
        </Link>
      </Typography>
    </AuthLayout>
  );
}