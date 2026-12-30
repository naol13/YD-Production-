export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  category: "Photography" | "Videography" | "Event Coverage" | "Post-Production";
  shortDescription: string;
  details: string;
  idealFor: string[];
  pricingNote: string;
}

export interface PortfolioCategory {
  id: string;
  label: string;
  description: string;
}

export interface PortfolioProject {
  slug: string;
  title: string;
  categoryId: string;
  categoryLabel: string;
  summary: string;
  description: string;
  location: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  posterUrl?: string;
  mediaAlt: string;
  approvedAssetNote: string;
  featuredInDiary?: boolean;
}

export interface SocialChannel {
  id: string;
  label: string;
  handle: string;
  url: string | null;
  note: string;
}

const cleanUrl = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
};

export const siteContent = {
  brand: {
    name: "YD Production",
    altName: "YD Studio / YD Production",
    subtitle: "Photography and Video",
    tagline: "Capture Your Special Moments!",
    location: "Dilla, Ethiopia",
    timezone: "Africa/Addis_Ababa",
    logoCircleSrc: "/images/yd-aperture-logo.png",
    bannerNavySrc: "/images/yd-banner-navy.jpg",
    introDescription:
      "YD Production is a creative photography and video production studio based in Dilla, Ethiopia. We help individuals, families, and organizations preserve meaningful occasions with thoughtful visual storytelling.",
    aboutStory: [
      "Based in Dilla, Ethiopia, YD Production focuses on photography and video production tailored to personal milestones and community celebrations.",
      "From intimate family gatherings such as baby showers and traditional Shimglina ceremonies to Nikah celebrations, full-day weddings, and studio portraits, our goal is to document every moment clearly, respectfully, and artistically.",
      "This official digital hub brings our service categories, studio identity, real portfolio gallery, verified contact channels, and structured booking-request workflow together in one reliable place.",
    ],
  },
  navigation: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Portfolio", href: "/portfolio" },
    { label: "Booking", href: "/booking" },
    { label: "Contact", href: "/contact" },
  ],
  contacts: {
    phones: [
      { display: "0916445202", href: "tel:+251916445202", label: "Primary Studio Line" },
      { display: "0910893008", href: "tel:+251910893008", label: "Secondary Studio Line" },
    ],
    socialChannels: [
      {
        id: "tiktok",
        label: "TikTok / Social",
        handle: "@yd.productio",
        url: cleanUrl(process.env.NEXT_PUBLIC_TIKTOK_URL),
        note: "Direct link activates once full URL is verified by client.",
      },
      {
        id: "telegram",
        label: "Telegram / Dilla Channel",
        handle: "@dillayd",
        url: cleanUrl(process.env.NEXT_PUBLIC_TELEGRAM_URL),
        note: "Direct link activates once full URL is verified by client.",
      },
      {
        id: "whatsapp",
        label: "WhatsApp",
        handle: "0916445202",
        url: cleanUrl(process.env.NEXT_PUBLIC_WHATSAPP_URL),
        note: "Available when configured with an approved WhatsApp link.",
      },
    ] satisfies SocialChannel[],
    mapUrl: cleanUrl(process.env.NEXT_PUBLIC_MAP_URL) || "https://maps.app.goo.gl/VR21rj6KeLd2YUpV6",
    addressNote: "In front of Dilla University Semera Campus, Dilla, Ethiopia",
  },
  services: [
    {
      id: "photography",
      slug: "photography",
      title: "Photography",
      category: "Photography",
      shortDescription:
        "Portrait, celebration, and event photography designed to capture genuine expressions and memorable details.",
      details:
        "Whether for studio-style portraits, family milestones, Nikah ceremonies, or outdoor event sessions in and around Dilla, photography coverage is planned around your schedule, lighting conditions, and preferred moments.",
      idealFor: ["Portraits & Studio", "Nikah & Shimglina", "Baby Showers", "Graduations"],
      pricingNote: "Custom quotation based on event duration, location, and coverage scope.",
    },
    {
      id: "videography",
      slug: "videography",
      title: "Videography",
      category: "Videography",
      shortDescription:
        "Cinematic video filming for weddings, ceremonies, and special occasions with clear sound and motion framing.",
      details:
        "Our videography service documents key speeches, rituals, and highlights so you can revisit the atmosphere and emotion of your occasion long after the day concludes.",
      idealFor: ["Weddings & Nikah", "Event Highlight Reels", "Full Ceremony Recording", "Promotional Clips"],
      pricingNote: "Custom quotation based on filming hours, location, and deliverables.",
    },
    {
      id: "event-coverage",
      slug: "event-coverage",
      title: "Combined Photo & Video Coverage",
      category: "Event Coverage",
      shortDescription:
        "Coordinated photography and videography coverage for multi-part celebrations and full-day occasions.",
      details:
        "Designed for events where still imagery and continuous video need to work seamlessly side by side without disrupting guests or ceremony flow.",
      idealFor: ["Full Wedding Days", "Shimglina & Ceremonies", "Baby Showers & Birthdays", "Organizational Events"],
      pricingNote: "Custom quotation tailored to your event timeline and venue details.",
    },
    {
      id: "post-production",
      slug: "post-production",
      title: "Editing & Post-Production",
      category: "Post-Production",
      shortDescription:
        "Careful photo retouching, colour grading, and video editing to deliver cohesive finished visuals.",
      details:
        "Every captured project goes through selection, colour balancing, and structured sequencing so your final photos and videos are clean, consistent, and ready to share.",
      idealFor: ["Photo Color Correction", "Highlight Video Sequencing", "Event Recap Edits", "Social-Ready Formats"],
      pricingNote: "Included in agreed coverage quotes or scoped separately upon request.",
    },
  ] satisfies ServiceItem[],
  eventTypes: [
    "Wedding",
    "Nikah",
    "Shimglina / Engagement",
    "Baby Shower",
    "Graduation",
    "Birthday / Family Celebration",
    "Corporate / Community Event",
    "Portrait / Studio Session",
    "Other Event",
  ] as const,
  portfolioCategories: [
    {
      id: "all",
      label: "All",
      description: "Complete showcase of YD Production photography, video reels, and studio identity.",
    },
    {
      id: "weddings",
      label: "Weddings",
      description: "Wedding couple portraits and celebration coverage captured by YD Production.",
    },
    {
      id: "nikah",
      label: "Nikah",
      description: "Nikah ceremony photography and celebratory highlights.",
    },
    {
      id: "shimglina",
      label: "Shimglina",
      description: "Traditional Shimglina celebration and cultural attire photography.",
    },
    {
      id: "portraits",
      label: "Portraits",
      description: "Clean studio and natural-light portrait sessions.",
    },
    {
      id: "highlights",
      label: "Highlights",
      description: "Featured cultural, group, and milestone sessions by YD Production.",
    },
    {
      id: "videos",
      label: "Videos",
      description: "Event video reels and ceremony motion highlights.",
    },
    {
      id: "brand-identity",
      label: "Studio Brand",
      description: "Official YD Production brand visuals and studio identity assets.",
    },
  ] satisfies PortfolioCategory[],
  portfolioProjects: [
    // WEDDINGS
    {
      slug: "wedding-couple-garden-embrace",
      title: "Outdoor Wedding Portrait — Garden Frame",
      categoryId: "weddings",
      categoryLabel: "Weddings",
      summary: "Bride and groom outdoor wedding portrait photographed by YD Production in natural foliage light.",
      description: "Full-day wedding photography capturing natural couple expressions and crisp white bridal detailing.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/weddings/Screenshot_20261218_160828_TikTok.jpg",
      mediaAlt: "Bride and groom smiling outdoors in wedding attire photographed by YD Production",
      approvedAssetNote: "YD Production portfolio",
      featuredInDiary: true,
    },
    {
      slug: "wedding-celebration-series-2",
      title: "Wedding Celebration — Couple Moment",
      categoryId: "weddings",
      categoryLabel: "Weddings",
      summary: "Romantic wedding session focusing on natural light and candid couple chemistry.",
      description: "Selected wedding highlight image from YD Production's wedding photography portfolio.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/weddings/Screenshot_20261218_160831_TikTok.jpg",
      mediaAlt: "Wedding celebration portrait by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "wedding-celebration-series-3",
      title: "Wedding Portrait — Bridal Elegance",
      categoryId: "weddings",
      categoryLabel: "Weddings",
      summary: "Composed bridal and ceremony portrait with soft editorial tonal grading.",
      description: "Wedding coverage documenting formal portraits and joyful celebration frames.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/weddings/Screenshot_20261218_160833_TikTok.jpg",
      mediaAlt: "Wedding bridal portrait by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "wedding-celebration-series-4",
      title: "Wedding Ceremony — Classic Frame",
      categoryId: "weddings",
      categoryLabel: "Weddings",
      summary: "Timeless wedding day portrait balanced for print and digital sharing.",
      description: "Part of YD Production's full-day wedding photography and video coverage.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/weddings/Screenshot_20261218_160836_TikTok.jpg",
      mediaAlt: "Classic wedding day portrait by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },

    // NIKAH
    {
      slug: "nikah-groom-throne-portrait",
      title: "Nikah Ceremony — Groom Portrait",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Joyful Nikah groom portrait set against floral gold-and-white ceremony decor.",
      description: "Captured during a Nikah celebration, highlighting authentic smiles and traditional formal attire.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/06bb31b97ac0ee8b78c6cb5933f1b1d5.webp",
      mediaAlt: "Smiling groom in white and gold traditional Nikah attire",
      approvedAssetNote: "YD Production portfolio",
      featuredInDiary: true,
    },
    {
      slug: "nikah-ceremony-highlight-2",
      title: "Nikah Celebration — Ceremony Frame II",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Dedicated Nikah event photography preserving family moments and ceremonial detail.",
      description: "Full Nikah coverage with balanced indoor flash and floral backdrop preservation.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/3c45f20791bc7cb6414fa2669edc3c49.webp",
      mediaAlt: "Nikah ceremony celebration photograph by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-3",
      title: "Nikah Celebration — Ceremony Frame III",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Candid and posed moments captured during a Nikah celebration in Dilla.",
      description: "Part of YD Production's Nikah photography and video coverage.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/405556bcea542b1f1cf43c29ec8bcedc.webp",
      mediaAlt: "Nikah ceremony frame by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-4",
      title: "Nikah Celebration — Ceremony Frame IV",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Rich color and crisp detail from our Nikah celebration coverage.",
      description: "Preserving formal attire, decor, and family warmth during the Nikah ceremony.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/843ecfb8c6e45ff7c258a1cbf733477d.webp",
      mediaAlt: "Nikah celebration photography by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-5",
      title: "Nikah Celebration — Ceremony Frame V",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Formal portrait and guest celebration moments at a Nikah gathering.",
      description: "Captured by YD Production photography team.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/b2364da129606e88ac7f58d2f9c728cf.webp",
      mediaAlt: "Nikah gathering portrait by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-6",
      title: "Nikah Celebration — Ceremony Frame VI",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Clean portrait lighting and ceremony storytelling for Nikah milestones.",
      description: "Selected Nikah ceremony highlight by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/ba58ec18b97fef57b543b8c67fdb129d.webp",
      mediaAlt: "Nikah milestone photography by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-7",
      title: "Nikah Celebration — Ceremony Frame VII",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Warm expressions and ceremonial highlights preserved in high resolution.",
      description: "Nikah ceremony documentation by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/d3183fc4719a42b0410190083c20d124.webp",
      mediaAlt: "Nikah ceremony portrait by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "nikah-ceremony-highlight-8",
      title: "Nikah Celebration — Ceremony Frame VIII",
      categoryId: "nikah",
      categoryLabel: "Nikah",
      summary: "Evening Nikah celebration coverage with clear, true-to-life color.",
      description: "Part of YD Production's Nikah gallery.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/nikah/ff5fca4f044cf089c4fb7be288bf54ef.webp",
      mediaAlt: "Evening Nikah celebration frame by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },

    // SHIMGLINA
    {
      slug: "shimglina-traditional-bride-portrait",
      title: "Shimglina Ceremony — Traditional Habesha Kemis",
      categoryId: "shimglna".replace("shimglna", "shimglina"),
      categoryLabel: "Shimglina",
      summary: "Joyful Shimglina engagement portrait framed against crimson and gold ceremonial drapery.",
      description: "Capturing traditional Ethiopian engagement celebrations with vibrant cultural color and natural joy.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/shimglna/Screenshot_20261218_161532_TikTok.jpg",
      mediaAlt: "Smiling woman in traditional Habesha Kemis dress at a Shimglina ceremony",
      approvedAssetNote: "YD Production portfolio",
      featuredInDiary: true,
    },
    {
      slug: "shimglina-celebration-frame-2",
      title: "Shimglina Ceremony — Cultural Celebration",
      categoryId: "shimglina",
      categoryLabel: "Shimglina",
      summary: "Traditional Shimglina celebration moment documented with clear lighting and warm color.",
      description: "Ceremonial photo coverage for Shimglina engagements and family gatherings.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/shimglna/Screenshot_20261218_162112_TikTok.jpg",
      mediaAlt: "Shimglina cultural engagement ceremony photo by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },

    // PORTRAITS
    {
      slug: "studio-portrait-pedestal-minimal",
      title: "Minimalist Studio Portrait — Pedestal Pose",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Clean soft-blue studio backdrop portrait with relaxed modern styling.",
      description: "Studio portrait session utilizing soft diffused lighting and clean minimal composition.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_160902_TikTok.jpg",
      mediaAlt: "Minimalist seated studio portrait photographed by YD Production",
      approvedAssetNote: "YD Production portfolio",
      featuredInDiary: true,
    },
    {
      slug: "studio-portrait-session-2",
      title: "Studio Portrait — Session II",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Individual studio portrait highlighting natural skin tones and crisp sharpness.",
      description: "Portrait session photographed at YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_160912_TikTok.jpg",
      mediaAlt: "Studio portrait session II by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-portrait-session-3",
      title: "Studio Portrait — Session III",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Expressive studio portrait with balanced soft-key lighting.",
      description: "Individual portrait photography tailored for personal milestones and profiles.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_160955_TikTok.jpg",
      mediaAlt: "Studio portrait session III by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-portrait-session-4",
      title: "Studio Portrait — Session IV",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Editorial-inspired studio framing with clean background separation.",
      description: "Portrait work by YD Production in Dilla, Ethiopia.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_160957_TikTok.jpg",
      mediaAlt: "Studio portrait session IV by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-portrait-session-5",
      title: "Studio Portrait — Session V",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Contemporary studio portrait session crafted for timeless prints.",
      description: "Clean color-graded portrait work by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_161009_TikTok.jpg",
      mediaAlt: "Studio portrait session V by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-portrait-session-6",
      title: "Studio Portrait — Session VI",
      categoryId: "portraits",
      categoryLabel: "Portraits",
      summary: "Poised studio portrait capturing personality and clean framing.",
      description: "Portrait photography by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/portrait/Screenshot_20261218_161018_TikTok.jpg",
      mediaAlt: "Studio portrait session VI by YD Production",
      approvedAssetNote: "YD Production portfolio",
    },

    // HIGHLIGHTS
    {
      slug: "cultural-duo-yellow-studio-portrait",
      title: "Cultural Celebration — Golden Attire Portrait",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Vibrant studio group portrait in coordinated yellow cultural attire.",
      description: "Joyful studio portrait highlighting bright traditional colors and genuine expressions.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_160714_TikTok.jpg",
      mediaAlt: "Joyful cultural group portrait in yellow traditional attire by YD Production",
      approvedAssetNote: "YD Production portfolio",
      featuredInDiary: true,
    },
    {
      slug: "studio-highlight-2",
      title: "Studio Highlight — Moment II",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Featured celebration photography from YD Production's studio archive.",
      description: "Selected studio and celebration frame by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_160725_TikTok.jpg",
      mediaAlt: "YD Production studio highlight II",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-3",
      title: "Studio Highlight — Moment III",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Celebratory session highlighting vibrant attire and natural warmth.",
      description: "Featured portrait & event highlight by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_160736_TikTok.jpg",
      mediaAlt: "YD Production studio highlight III",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-4",
      title: "Studio Highlight — Moment IV",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Milestone celebration portrait with soft tonal finishing.",
      description: "Part of YD Production's featured portfolio.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_161221_TikTok.jpg",
      mediaAlt: "YD Production studio highlight IV",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-5",
      title: "Studio Highlight — Moment V",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Crisp studio lighting and balanced color across group celebrations.",
      description: "Selected session by YD Production in Dilla, Ethiopia.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_161228_TikTok.jpg",
      mediaAlt: "YD Production studio highlight V",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-6",
      title: "Studio Highlight — Moment VI",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Event and portrait highlight preserving candid smiles.",
      description: "Captured by YD Production photography team.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_161422_TikTok.jpg",
      mediaAlt: "YD Production studio highlight VI",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-7",
      title: "Studio Highlight — Moment VII",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Memorable celebration frame ready for albums and sharing.",
      description: "Featured visual work by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_161438_TikTok.jpg",
      mediaAlt: "YD Production studio highlight VII",
      approvedAssetNote: "YD Production portfolio",
    },
    {
      slug: "studio-highlight-8",
      title: "Studio Highlight — Moment VIII",
      categoryId: "highlights",
      categoryLabel: "Highlights",
      summary: "Vibrant celebration session captured in Dilla, Ethiopia.",
      description: "Featured studio visual by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/portfolio/highlights/Screenshot_20261218_161442_TikTok.jpg",
      mediaAlt: "YD Production studio highlight VIII",
      approvedAssetNote: "YD Production portfolio",
    },

    // VIDEOS
    {
      slug: "nikah-highlight-video-reel",
      title: "Nikah Celebration — Video Reel",
      categoryId: "videos",
      categoryLabel: "Videos",
      summary: "Motion highlight reel documenting a Nikah celebration filmed by YD Production.",
      description: "Edited ceremony video reel with smooth transitions and celebratory pacing. Plays muted by default with full viewer playback controls.",
      location: "Dilla, Ethiopia",
      mediaType: "video",
      mediaUrl: "/portfolio/videos/5a3bbea13fba8c0cbf67a67b43d75b43.mp4",
      mediaAlt: "YD Production Nikah celebration video reel",
      approvedAssetNote: "YD Production video reel",
      featuredInDiary: true,
    },
    {
      slug: "event-highlight-video-reel-2",
      title: "Event Highlight Film — Reel II",
      categoryId: "videos",
      categoryLabel: "Videos",
      summary: "Event videography highlight capturing ceremony energy and celebration details.",
      description: "Filmed and edited by YD Production's videography team in Dilla, Ethiopia.",
      location: "Dilla, Ethiopia",
      mediaType: "video",
      mediaUrl: "/portfolio/videos/173765d8ffc7692303e3c827fbbbf2eb.mp4",
      mediaAlt: "YD Production event highlight film reel II",
      approvedAssetNote: "YD Production video reel",
      featuredInDiary: true,
    },
    {
      slug: "event-highlight-video-reel-3",
      title: "Celebration Motion Film — Reel III",
      categoryId: "videos",
      categoryLabel: "Videos",
      summary: "Cinematic event motion recap edited for memorable storytelling.",
      description: "Edited highlight sequence by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "video",
      mediaUrl: "/portfolio/videos/174236537fa909cbfaec7582ff425fa6.mp4",
      mediaAlt: "YD Production celebration motion film reel III",
      approvedAssetNote: "YD Production video reel",
    },
    {
      slug: "event-highlight-video-reel-4",
      title: "Full Ceremony Highlight — Reel IV",
      categoryId: "videos",
      categoryLabel: "Videos",
      summary: "Extended event film capturing key rituals, music, and candid celebration.",
      description: "Full-motion videography coverage by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "video",
      mediaUrl: "/portfolio/videos/c2ff0214fd8c3588ef8b4ddc5a51ca83.mp4",
      mediaAlt: "YD Production ceremony highlight reel IV",
      approvedAssetNote: "YD Production video reel",
    },
    {
      slug: "event-highlight-video-reel-5",
      title: "Studio & Event Recap — Reel V",
      categoryId: "videos",
      categoryLabel: "Videos",
      summary: "Short-form edited recap showcasing YD Production's visual pacing.",
      description: "Post-production highlight edit by YD Production.",
      location: "Dilla, Ethiopia",
      mediaType: "video",
      mediaUrl: "/portfolio/videos/c5e6f4fa17d91ede94607885fb857eda.mp4",
      mediaAlt: "YD Production studio recap reel V",
      approvedAssetNote: "YD Production video reel",
    },

    // BRAND IDENTITY
    {
      slug: "yd-production-official-brand-identity",
      title: "YD Production — Official Studio Identity",
      categoryId: "brand-identity",
      categoryLabel: "Studio Brand",
      summary: "Official dark-navy lens banner and circular aperture emblem for YD Production in Dilla, Ethiopia.",
      description:
        "This showcase presents the verified visual identity supplied for YD Production Photography and Video.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/images/yd-banner-navy.jpg",
      mediaAlt: "YD Production dark navy studio banner with white aperture emblem and camera lenses",
      approvedAssetNote: "Approved client brand asset",
    },
    {
      slug: "yd-production-circular-emblem",
      title: "YD Production — Aperture Seal & Badge",
      categoryId: "brand-identity",
      categoryLabel: "Studio Brand",
      summary: "High-contrast studio aperture mark representing YD Production.",
      description:
        "The transparent aperture emblem adapts seamlessly across both dark obsidian and crisp light editorial surfaces.",
      location: "Dilla, Ethiopia",
      mediaType: "image",
      mediaUrl: "/images/yd-aperture-logo.png",
      mediaAlt: "YD Production transparent aperture logo mark",
      approvedAssetNote: "Approved client brand asset",
    },
  ] satisfies PortfolioProject[],
  booking: {
    confirmationTemplate:
      "Thank you. Your request has been received successfully. Your reference number is [REFERENCE]. This is a request only, not a confirmed booking. Our team will review the details and contact you to discuss availability and next steps.",
    privacyNotice:
      "Your name, phone number, event details, and message are collected solely to review your inquiry and contact you regarding your requested photography or video service. Submitted inquiries are never published publicly.",
    availabilityPolicy:
      "Submitting this form sends a booking/quotation request for consideration. Preferred dates are not automatically reserved until YD Production reviews availability and confirms details with you directly.",
    pricingPolicy:
      "Pricing varies by event type, duration, location, and selected services. Submit your request below for a tailored quotation.",
  },
} as const;
