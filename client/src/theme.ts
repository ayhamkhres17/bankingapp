import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",

    primary: {
      main: "#155EEF",
      dark: "#004EEB",
      light: "#E8F0FF",
    },

    secondary: {
      main: "#101828",
    },

    background: {
      default: "#F5F7FA",
      paper: "#FFFFFF",
    },

    text: {
      primary: "#101828",
      secondary: "#667085",
    },

    success: {
      main: "#12B76A",
    },

    error: {
      main: "#F04438",
    },
  },

  typography: {
    fontFamily:
      '"Inter", "Segoe UI", "Roboto", "Arial", sans-serif',

    h3: {
      fontWeight: 700,
    },

    h4: {
      fontWeight: 700,
    },

    h5: {
      fontWeight: 700,
    },

    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },

  shape: {
    borderRadius: 12,
  },

  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          minHeight: 46,
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          boxShadow:
            "0 8px 30px rgba(16, 24, 40, 0.08)",
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
    },
  },
});

export default theme;