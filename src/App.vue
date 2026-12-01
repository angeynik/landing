<script setup>
import TheHeader from './components/TheHeader.vue';
import HeroSection from './components/HeroSection.vue';
import PainsSection from './components/PainsSection.vue';
import DemoSection from './components/DemoSection.vue';
import FeaturesSection from './components/FeaturesSection.vue';
import CompareSection from './components/CompareSection.vue';
import PackagesSection from './components/PackagesSection.vue';
import StepsSection from './components/StepsSection.vue';
import QuizSection from './components/QuizSection.vue';
import FaqSection from './components/FaqSection.vue';
import FinalCta from './components/FinalCta.vue';
import TheFooter from './components/TheFooter.vue';
import LeadModal from './components/LeadModal.vue';
import MobileBar from './components/MobileBar.vue';
import ExitIntent from './components/ExitIntent.vue';
</script>

<template>
  <TheHeader />
  <main>
    <HeroSection />
    <PainsSection />
    <DemoSection />
    <FeaturesSection />
    <PackagesSection />
    <CompareSection />
    <StepsSection />
    <QuizSection />
    <FaqSection />
    <FinalCta />
  </main>
  <TheFooter />
  <LeadModal />
  <MobileBar />
  <ExitIntent />
</template>
