/* Reuse the template by editing this file only. Empty channels are not shown.
   purpose and payment-link notes accept text or an object keyed by language.
   Verify every address and network in the receiving wallet before publishing. */
window.DONATIONS_CONFIG = {
  projectName: "Scrollia",
  mark: "S",
  contactEmail: "contact@scrollia.org",
  purpose: "",
  accent: "",

  paymentLinks: [
    {
      id: "github",
      name: "GitHub Sponsors",
      url: "",
      kind: "both",
      noteKey: "support.githubNote",
      recommended: true,
    },
    {
      id: "kofi",
      name: "Ko-fi",
      url: "",
      kind: "one-time",
      noteKey: "support.kofiNote",
    },
    {
      id: "liberapay",
      name: "Liberapay",
      url: "",
      kind: "recurring",
      noteKey: "support.liberapayNote",
    },
    {
      id: "stripe",
      name: "Stripe Payment Link",
      url: "",
      kind: "one-time",
      noteKey: "support.stripeNote",
    },
  ],

  crypto: [
    {
      id: "bitcoin",
      name: "Bitcoin",
      symbol: "BTC",
      mark: "₿",
      network: "Bitcoin",
      address: "",
      uriScheme: "bitcoin",
    },
    {
      id: "ethereum",
      name: "Ether",
      symbol: "ETH",
      mark: "Ξ",
      network: "Ethereum Mainnet",
      address: "",
      uriScheme: "ethereum",
      chainId: 1,
    },
    {
      id: "monero",
      name: "Monero",
      symbol: "XMR",
      mark: "XMR",
      network: "Monero",
      address: "",
      uriScheme: "monero",
    },
  ],
};
