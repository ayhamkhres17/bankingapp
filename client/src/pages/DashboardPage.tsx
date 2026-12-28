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
  SmartToy,
  SupportAgent,
} from "@mui/icons-material";

import { useNavigate } from "react-router";

import api, { logout } from "../api/api";
import { io } from "socket.io-client";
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

  const [notice, setNotice] = useState("");
  const [error, setError] =
    useState("");


  useEffect(() => {
    let active = true;
    let generation = 0;
    const loadDashboard = async () => {
      const request = ++generation;
      try {
        const [
          userResponse,
          transactionsResponse,
        ] = await Promise.all([
          api.get("/api/users/me"),
          api.get("/api/transactions"),
        ]);

        if (!active || request !== generation) return;
        setError("");
        setUser(
          userResponse.data.user
        );

        setTransactions(
          transactionsResponse.data.transactions
        );
      } catch (error: any) {
        if (!active || request !== generation) return;
        if (
          error.response?.status === 401
        ) {

          navigate("/login");
          return;
        }

        setError(
          error.response?.data?.message ||
            "Could not load dashboard"
        );
      } finally {
        if (active && request === generation) setLoading(false);
      }
    };

    loadDashboard();
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin, {
      withCredentials: true,
      transports: ["websocket"],
    });
    let recovering = false;
    const reconnect = async () => {
      if (!active || recovering) return;
      recovering = true;
      try {
        await api.get("/api/auth/session");
        if (active) socket.connect();
      } catch {
        if (active) setError("Could not reconnect to notifications.");
      }
    };
    socket.on("disconnect", reason => {
      if (reason === "io server disconnect") void reconnect();
    });
    socket.on("connect_error", error => {
      if (error.message === "Unauthorized") void reconnect();
    });
    socket.on("connect", () => { recovering = false; void loadDashboard(); });
    socket.on("transfer:completed", (event: { type: string }) => {
      if (event.type === "received") setNotice("You received a new transfer.");
      void loadDashboard();
    });
    return () => {
      active = false;
      socket.disconnect();
    };
  }, [navigate]);


  const openVideo = async (transferId: string) => {
    const tab = window.open("about:blank", "_blank");
    if (!tab) { setError("Allow popups to open the video call."); return; }
    tab.opener = null;
    try {
      const response = await api.get(`/api/transfers/${transferId}/video`);
      tab.location.href = response.data.url;
    } catch {
      tab.close();
      setError("Could not open video call.");
    }
  };

  const handleLogout = () => {
    void logout().catch(error => setError(error.message));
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
        {/* PAGE HEADER */}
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


        {notice && <Alert severity="success" onClose={() => setNotice("")} sx={{ mb: 3 }}>{notice}</Alert>}
        {/* ERROR */}
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
          >
            {error}
          </Alert>
        )}


        {/* MAIN DASHBOARD LAYOUT */}
        <Box
          sx={{
            display: "grid",

            gridTemplateColumns: {
              xs: "1fr",

              md: "minmax(0, 1fr) 320px",
            },

            gap: 3,

            alignItems: "start",
          }}
        >
          {/* ========================= */}
          {/* LEFT SIDE */}
          {/* ========================= */}

          <Box>
            {/* BALANCE CARD */}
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
                  sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}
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
                        user?.balance ??
                        0
                      ).toLocaleString()}
                    </Typography>
                  </Box>


                  <Button
                    variant="contained"
                    startIcon={
                      <ArrowOutward />
                    }
                    onClick={() =>
                      navigate(
                        "/transfer"
                      )
                    }
                    sx={{
                      backgroundColor:
                        "white",

                      color:
                        "primary.main",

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


            {/* TRANSACTIONS HEADER */}
            <Stack
              direction="row"
              sx={{ justifyContent: "space-between", alignItems: "center",
                mb: 2,
              }}
            >
              <Typography
                variant="h5"
              >
                Recent Transactions
              </Typography>

              <Chip
                label={`${transactions.length} transactions`}
                variant="outlined"
              />
            </Stack>


           
            {/* TRANSACTIONS */}
            <Card
              sx={{
                  maxHeight: {
                    xs: 360,
                    md: 430,
                  },

                  overflowY: "auto",

                  scrollbarWidth: "thin",
                }}
            >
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
                    Your recent banking activity
                    will appear here.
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
                          sx={{ justifyContent: "space-between", alignItems: "center",
                            p: 3,
                          }}
                        >
                          {/* LEFT PART */}
                          <Stack
                            direction="row"
                            spacing={2}
                            sx={{ alignItems: "center" }}
                          >
                            <Box
                              sx={{
                                width: 46,
                                height: 46,
                                borderRadius:
                                  "50%",
                                display: "flex",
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
                                sx={{ fontWeight: 600 }}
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
                              <Button size="small" onClick={() => void openVideo(transaction.transferId)}>Video call</Button>
                            </Box>
                          </Stack>

                          {/* AMOUNT */}
                          <Typography
                            variant="h6"
                            color={
                              received
                                ? "success.main"
                                : "text.primary"
                            }
                          >
                            {received
                              ? "+"
                              : "-"}

                            ₪
                            {
                              Math.abs(transaction.amount)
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
          </Box>


          {/* ========================= */}
          {/* RIGHT SIDE */}
          {/* ========================= */}

          <Card
            sx={{
              position: {
                md: "sticky",
              },

              top: {
                md: 24,
              },
            }}
          >
            <CardContent>
              <Typography
                variant="h6"
                gutterBottom
              >
                Help & AI
              </Typography>


              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  mb: 3,
                }}
              >
                Get help with NovaBank
                or ask questions about
                your account.
              </Typography>


              <Stack spacing={2}>
                {/* AI BANKING ASSISTANT */}
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={
                    <SmartToy />
                  }
                  onClick={() =>
                    navigate(
                      "/assistant"
                    )
                  }
                >
                  AI Banking Assistant
                </Button>


                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Ask about your balance,
                  recent transactions,
                  and transfers.
                </Typography>


                <Divider />


                {/* CUSTOMER SERVICE */}
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={
                    <SupportAgent />
                  }
                  onClick={() =>
                    navigate("/chat")
                  }
                >
                  Customer Service Chat
                </Button>


                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Get general help using
                  the NovaBank
                  application.
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}