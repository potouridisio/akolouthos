import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Inter: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
// GFS Didot: οι τίτλοι (η κλασική ελληνική γραμματοσειρά των βιβλίων· με την Inter του κειμένου).
import '@fontsource/gfs-didot/greek.css';
import '@fontsource/gfs-didot/latin.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
