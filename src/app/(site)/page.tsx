import Hero from "@/components/main/home/1-hero/Hero";
import AboutUsSection from "@/components/main/home/2-aboutus/AboutUsSection";
import BadgesMarqueeSection from "@/components/main/home/3-marquee/BadgesMarqueeSection";
import TeamSection from "@/components/main/home/4-team/TeamSection";
import AwardedPublicationsHeaderSection from "@/components/main/home/5-publications/AwardedPublicationSection";
import ResearchesSection from "@/components/main/home/6-researches/ResearchesSection";
import CallToActionSection from "@/components/main/home/8-sendresume/CallToActionSection";
import GradientBackground from "@/components/main/home/GradientBackground";
import {
  getSitePublications,
  getSiteResearches,
  getSiteTeam,
  teamBadges,
} from "@/lib/site-data";

export default async function Home() {
  const [team, publications, researches] = await Promise.all([
    getSiteTeam(),
    getSitePublications(),
    getSiteResearches(),
  ]);

  return (
    <>
      <Hero />
      <GradientBackground>
        <AboutUsSection />
        <BadgesMarqueeSection badges={teamBadges(team)} />
        <TeamSection team={team} />
        <AwardedPublicationsHeaderSection publications={publications} />
        <ResearchesSection researches={researches} />
        <CallToActionSection />
      </GradientBackground>
    </>
  );
}
