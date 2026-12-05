import {
  AppBar,
  Box,
  Button,
  Container,
  Toolbar,
  Typography,
} from "@mui/material";

type AppHeaderProps = {
  email?: string;
  onLogout: () => void;
};

export default function AppHeader({
  email,
  onLogout,
}: AppHeaderProps) {
  return (
    <AppBar
      position="static"
      elevation={0}
      color="inherit"
      sx={{
        borderBottom:
          "1px solid #EAECF0",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar
          disableGutters
          sx={{
            minHeight: 72,
            justifyContent:
              "space-between",
          }}
        >
          <Box>
            <Typography
              variant="h5"
              color="primary"
              sx={{ fontWeight: 800 }}
            >
              NovaBank
            </Typography>

            {email && (
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {email}
              </Typography>
            )}
          </Box>

          <Button
            variant="outlined"
            onClick={onLogout}
          >
            Sign Out
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}