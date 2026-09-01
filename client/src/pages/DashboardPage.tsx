import {
  useEffect,
  useState,
} from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import {
  ArrowOutward,
  CallReceived,
  Send,
} from "@mui/icons-material";

import { useNavigate } from "react-router";

import api from "../api/api";
import AppHeader from "../components/AppHeader";

type User = {
  id: string;
  email: string;
  phone: string;
  balance: number;
  isVerified: boolean;
};

type Transaction = {
  id: string;
  transferId: string;
  counterpartyEmail: string;
  amount: number;
  type: "sent" | "received";
  createdAt: string;
};

export default function DashboardPage() {
  const navigate = useNavigate();

  const [user, setUser] =
    useState<User | null>(null);

  const [transactions, setTransactions] =
    useState<Transaction[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [
          userResponse,
          transactionsResponse,
        ] = await Promise.all([
          api.get("/api/users/me"),
          api.get("/api/transactions"),
        ]);

        setUser(userResponse.data.user);

        setTransactions(
          transactionsResponse.data
            .transactions
        );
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
            "Could not load dashboard"
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor:
          "background.default",
      }}
    >
      <AppHeader
        email={user?.email}
        onLogout={handleLogout}
      />

      <Container
        maxWidth="lg"
        sx={{ py: 5 }}
      >
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h4"
            gutterBottom
          >
            Welcome back
          </Typography>

          <Typography
            color="text.secondary"
          >
            Here's an overview of your
            account.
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

        <Card
          sx={{
            mb: 5,
            background:
              "linear-gradient(135deg, #155EEF 0%, #004EEB 100%)",
            color: "white",
          }}
        >
          <CardContent
            sx={{
              p: {
                xs: 3,
                sm: 5,
              },
            }}
          >
            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              justifyContent="space-between"
              alignItems={{
                xs: "flex-start",
                sm: "center",
              }}
              spacing={3}
            >
              <Box>
                <Typography
                  sx={{
                    opacity: 0.8,
                    mb: 1,
                  }}
                >
                  Available Balance
                </Typography>

                <Typography
                  variant="h3"
                >
                  ₪
                  {(
                    user?.balance ?? 0
                  ).toLocaleString()}
                </Typography>
              </Box>

              <Button
                variant="contained"
                startIcon={
                  <ArrowOutward />
                }
                onClick={() =>
                  navigate("/transfer")
                }
                sx={{
                  backgroundColor:
                    "white",
                  color: "primary.main",

                  "&:hover": {
                    backgroundColor:
                      "#F2F4F7",
                  },
                }}
              >
                Transfer Money
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 2 }}
        >
          <Typography variant="h5">
            Recent Transactions
          </Typography>

          <Chip
            label={`${transactions.length} transactions`}
            variant="outlined"
          />
        </Stack>

        <Card>
          {transactions.length === 0 ? (
            <CardContent
              sx={{
                py: 6,
                textAlign: "center",
              }}
            >
              <Typography
                variant="h6"
                gutterBottom
              >
                No transactions yet
              </Typography>

              <Typography
                color="text.secondary"
              >
                Your recent banking
                activity will appear here.
              </Typography>
            </CardContent>
          ) : (
            transactions.map(
              (
                transaction,
                index
              ) => {
                const received =
                  transaction.type ===
                  "received";

                return (
                  <Box
                    key={
                      transaction.id
                    }
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ p: 3 }}
                    >
                      <Stack
                        direction="row"
                        spacing={2}
                        alignItems="center"
                      >
                        <Box
                          sx={{
                            width: 46,
                            height: 46,
                            borderRadius:
                              "50%",
                            display:
                              "flex",
                            alignItems:
                              "center",
                            justifyContent:
                              "center",
                            backgroundColor:
                              received
                                ? "#ECFDF3"
                                : "#FFF4ED",
                          }}
                        >
                          {received ? (
                            <CallReceived />
                          ) : (
                            <Send />
                          )}
                        </Box>

                        <Box>
                          <Typography
                            fontWeight={
                              600
                            }
                          >
                            {
                              transaction.counterpartyEmail
                            }
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            {received
                              ? "Received"
                              : "Sent"}
                            {" · "}
                            {new Date(
                              transaction.createdAt
                            ).toLocaleDateString()}
                          </Typography>
                        </Box>
                      </Stack>

                      <Typography
                        variant="h6"
                        color={
                          received
                            ? "success.main"
                            : "text.primary"
                        }
                      >
                        {transaction.amount >
                        0
                          ? "+"
                          : ""}
                        ₪
                        {
                          transaction.amount
                        }
                      </Typography>
                    </Stack>

                    {index <
                      transactions.length -
                        1 && (
                      <Divider />
                    )}
                  </Box>
                );
              }
            )
          )}
        </Card>
      </Container>
    </Box>
  );
}