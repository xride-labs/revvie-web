import {
  Navbar,
  HeroSection,
  CountdownSection,
  EcosystemSection,
  FeaturesSection,
  InvestSection,
  MarketplaceSection,
  ClosingSection,
  Footer,
} from '@/components/landing'

export default function Home() {
  return (
    <main className="landing-shell min-h-screen bg-canvas">
      <Navbar />
      <HeroSection />
      <CountdownSection />
      <EcosystemSection />
      <FeaturesSection />
      <InvestSection />
      <MarketplaceSection />
      <ClosingSection />
      <Footer />
    </main>
  )
}
