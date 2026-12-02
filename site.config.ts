import { defineSiteConfig } from "./src/config/site";

export const siteConfig = defineSiteConfig({
  author: "Danyang Chen",
  title: "Danyang Chen (陈丹阳)",
  siteUrl: "https://danieldanyang.github.io",
  description: "Danyang Chen (陈丹阳), an undergraduate at CUHK-Shenzhen (The Chinese University of Hong Kong, Shenzhen), currently working on pretraining infrastructure at Qwen.",
  keywords: ["Danyang Chen", "陈丹阳", "pretraining infrastructure", "Qwen", "WeLM", "Tencent WeChat Group"],
  hero: {
    headline: "Working on pretraining infrastructure at Qwen.",
    subheadline: "I am a fourth-year undergraduate at CUHK-Shenzhen (The Chinese University of Hong Kong, Shenzhen), currently working on pretraining infrastructure at Qwen. Previously, I interned on pretraining infrastructure at Kling AI and Tencent WeChat Group’s WeLM and contributed to UCCL.",
    profileImage: "/profile-mountain.jpg",
    profileImageWidth: 1018,
    profileImageHeight: 1545,
    profileAlt: "Portrait of Danyang Chen",
  },
  affiliations: [{ role: "Undergraduate at", institution: "CUHK-Shenzhen" }],
  researchInterests: [],
  socialLinks: [
    { label: "GitHub", href: "https://github.com/DanielDanyang", icon: "i-mdi:github" },
    { label: "Email", href: "mailto:danyangchen@link.cuhk.edu.cn", icon: "i-mdi:email-outline" },
    { label: "Google Scholar", href: "https://scholar.google.com/citations?user=0W3MJCUAAAAJ&hl=en", icon: "i-academicons:google-scholar" },
    { label: "Zhihu", href: "https://www.zhihu.com/people/daniel-87-41-57", icon: "i-mdi:link-variant" },
    { label: "WeChat", href: "/wechat-qr.png", icon: "i-mdi:wechat" },
  ],
  navLinks: [
    { href: "/", label: "Home" },
    { href: "/personal/", label: "Personal" },
  ],
  ogImage: "/profile.jpg",
  ogImageAlt: "Portrait of Danyang Chen",
  ogImageWidth: 413,
  ogImageHeight: 531,
  footer: { showAuthor: true, showProfileLinks: false },
  pageTitles: {
    about: { title: "About", description: "A little about my academic background and research experience." },
    researches: { title: "Publications", description: "Research on GPU fabrics and machine learning systems." },
    projects: { title: "Projects", description: "Selected research and open-source contributions." },
  },
  homeBlocks: {
    hero: { enabled: true },
    showcase: { enabled: false, title: "Selected Projects", description: "Research & open source" },
    publications: { enabled: false, title: "Selected Publication", description: "GPU fabrics and LLM systems" },
    posts: { enabled: false },
  },
});
export default siteConfig;
