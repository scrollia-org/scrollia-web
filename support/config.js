/* Reuse the template by editing this file only. Empty channels are not shown.
   purpose, impact and payment-link notes accept text or objects by language.
   Verify every address, network and token contract before publishing. */
window.DONATIONS_CONFIG = {
  projectName: "Scrollia",
  contactEmail: "contact@scrollia.org",
  purpose: "",
  accent: "",


  /* Every donation is a cascade donation: defaultShare % goes to the fund and
     the page states it as text, the donor does not choose it (docs/DESIGN.md
     §26.11). Shown with the fund at zero: nothing is reserved until donations
     cover Scrollia's costs, and the text says so. Before reserving anything,
     current must come from the payment ledger and the texts must change. */
  cascade: {
    enabled: true,
    currency: "USD",
    threshold: 100,
    current: 0,
    defaultShare: 20,
    recipients: [
      {
        id: "gutenberg",
        name: "Project Gutenberg",
        icon: "book",
        url: "https://www.gutenberg.org/donate/",
        share: 53,
        descriptionKey: "support.cascadeGutenberg",
      },
      {
        id: "standard-ebooks",
        name: "Standard Ebooks",
        icon: "edit",
        url: "https://standardebooks.org/donate",
        share: 26,
        descriptionKey: "support.cascadeStandard",
      },
      {
        id: "liberliber",
        name: "Liber Liber",
        icon: "heart",
        url: "https://liberliber.it/aiuta/donazione/",
        share: 7,
        descriptionKey: "support.cascadeLiber",
      },
      {
        id: "ebooks-gratuits",
        name: "Ebooks libres et gratuits",
        icon: "book",
        url: "https://www.ebooksgratuits.com/",
        share: 7,
        descriptionKey: "support.cascadeElg",
      },
      {
        id: "wikimedia",
        name: "Wikimedia",
        icon: "wikimediafoundation",
        url: "https://wikimediafoundation.org/give/",
        share: 7,
        descriptionKey: "support.cascadeWikimedia",
      },
    ],
  },

  paymentLinks: [
    {
      id: "kofi",
      name: "Ko-fi",
      icon: "kofi",
      url: "https://ko-fi.com/scrollia",
      kind: "one-time",
      noteKey: "support.kofiNote",
    },
    {
      id: "liberapay",
      name: "Liberapay",
      icon: "liberapay",
      url: "",
      kind: "recurring",
      noteKey: "support.liberapayNote",
    },
  ],

  /* Scrollia's own wallet, created 2026-12-07; every address checked with a
     second tool (infra/donations/public-addresses.json, docs/BACKLOG.md).
     USDC on Base/Polygon, USDT on Polygon and ETH share one EVM address
     (USDT also on TRON: the most used, but costly to send); Monero uses
     subaddress 1 «Scrollia web». */
  crypto: [
    {
      id: "usdc-base",
      name: "USD Coin",
      symbol: "USDC",
      icon: "usdc",
      mark: "$",
      network: "Base",
      address: "0x80671F0056Bd35Af460DA0F1e92Cd84A02352439",
      tokenStandard: "ERC-20",
      tokenContract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      contractUrl: "https://basescan.org/token/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      chainId: 8453,
    },
    {
      id: "usdc-polygon",
      name: "USD Coin",
      symbol: "USDC",
      icon: "usdc",
      mark: "$",
      network: "Polygon PoS",
      address: "0x80671F0056Bd35Af460DA0F1e92Cd84A02352439",
      tokenStandard: "ERC-20",
      tokenContract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      contractUrl: "https://polygonscan.com/token/0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      chainId: 137,
    },
    {
      id: "usdt-tron",
      name: "Tether",
      symbol: "USDT",
      icon: "usdt",
      mark: "₮",
      network: "TRON",
      address: "TKgmav3N8gWpKvbEwhvJFSrjyKjsRdXAFk",
      tokenStandard: "TRC20",
      tokenContract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
      contractUrl: "https://tronscan.org/#/token20/TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
    },
    {
      id: "usdt-polygon",
      name: "Tether",
      symbol: "USDT",
      icon: "usdt",
      mark: "₮",
      network: "Polygon PoS",
      address: "0x80671F0056Bd35Af460DA0F1e92Cd84A02352439",
      tokenStandard: "ERC-20",
      tokenContract: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
      contractUrl: "https://polygonscan.com/token/0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
      chainId: 137,
    },
    {
      id: "bitcoin",
      name: "Bitcoin",
      symbol: "BTC",
      icon: "btc",
      mark: "₿",
      network: "Bitcoin",
      address: "bc1qrdse3662q9ytkc3kll55a583my803yjg58wtn0",
    },
    {
      id: "ethereum",
      name: "Ether",
      symbol: "ETH",
      icon: "eth",
      mark: "Ξ",
      network: "Ethereum Mainnet",
      address: "0x80671F0056Bd35Af460DA0F1e92Cd84A02352439",
      chainId: 1,
    },
    {
      id: "monero",
      name: "Monero",
      symbol: "XMR",
      icon: "xmr",
      mark: "XMR",
      network: "Monero",
      address: "8C7WbaeNzHg8kxfCvYuY7U8e7SS6tnxQt3dYMx86wCB3HgwYcn66itxRvnNsbJz7UyhUQT14Bg8SyG3MbajuoXCc9pRDmWV",
      /* Public on purpose (owner decision, docs/DESIGN.md §26.12): the VIEW key
         shows incoming payments and cannot spend. Never the spend key or seed. */
      audit: {
        address: "46XyUFsmtwkAzhkHTgHk4gEgKe7QtEekgcVmnMrMcTPEVp4yibg82XJbFa7DpR7PDVL2eRyKXtMhcModbjPNUXNQUsuJtLk",
        viewKey: "9a0edcb02e039e7c9604de97596b74176ec51e837d632980ef81732f8a3e0d0e",
        restoreHeight: 3821600,
      },
    },
  ],
};
