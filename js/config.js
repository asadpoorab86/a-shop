/* A-Shop public configuration.
   The anon/publishable key is intended for browser code and is protected by
   Row Level Security in backend/schema.sql. NEVER put a service/secret key here. */
window.ASHOP_CONFIG = {
  backendUrl: "https://mdqvzuecofbqrvex4wmj.baas.arianet.app",
  anonKey: "eyJhbGciOiJFUzI1NiIsImtpZCI6ImtfOTQyOThlMzBlMWU0MjRmOCIsInR5cCI6IkpXVCJ9.eyJleHAiOjIxMTI0MTMzMDEsImlhdCI6MTc5NzA1MzMwMSwiaXNzIjoiaHR0cHM6Ly9tZHF2enVlY29mYnFydmV4NHdtai5iYWFzLmFyaWFuZXQuYXBwL2F1dGgvdjEiLCJyZWYiOiJtZHF2enVlY29mYnFydmV4NHdtaiIsInJvbGUiOiJhbm9uIn0.vYx3fRkbMCJF7uT6K2bNUEvySKxdeOkek3B1eGKF2hk_5NGlbSjdNmVhQ2dh431742QKqDKsEHIQkow7bjJmdQ",
  storeName: "A-Shop",
  freeShippingThreshold: 2000000,
  shippingCost: 79000
};
