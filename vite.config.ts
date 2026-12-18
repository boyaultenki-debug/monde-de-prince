import { defineConfig } from 'vite';

export default defineConfig({
  // chemins relatifs : le dossier dist/ marche même dans un sous-dossier d'un hébergeur
  base: './',
  build: {
    // ne jamais transformer les sprites en texte base64 : chaque PNG reste un fichier
    assetsInlineLimit: 0,
  },
  server: {
    // pour tester sur le téléphone (même Wi-Fi) : l'adresse "Network" affichée par npm run dev
    host: true,
  },
});
