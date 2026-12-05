import {
  Box,
  Card,
  CardContent,
  Container,
  Typography,
} from "@mui/material";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export default function AuthLayout({
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        background:
          "linear-gradient(135deg, #F5F7FA 0%, #E8F0FF 100%)",
      }}
    >
      <Container
        maxWidth="sm"
        sx={{
          display: "flex",
          alignItems: "center",
          py: 5,
        }}
      >
        <Box sx={{ width: "100%" }}>
          <Box
            sx={{
              textAlign: "center",
              mb: 4,
            }}
          >
            <Typography
              variant="h4"
              color="primary"
              sx={{ fontWeight: 800 }}
            >
              NovaBank
            </Typography>

            <Typography
              color="text.secondary"
            >
              Secure digital banking
            </Typography>
          </Box>

          <Card>
            <CardContent
              sx={{
                p: {
                  xs: 3,
                  sm: 5,
                },
              }}
            >
              <Typography
                variant="h4"
                gutterBottom
              >
                {title}
              </Typography>

              <Typography
                color="text.secondary"
                sx={{ mb: 4 }}
              >
                {subtitle}
              </Typography>

              {children}
            </CardContent>
          </Card>

          <Typography
            align="center"
            color="text.secondary"
            variant="body2"
            sx={{ mt: 3 }}
          >
            Secure banking powered by
            encrypted communication.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}