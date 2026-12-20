ALTER TABLE "PricingConfig" ADD COLUMN "showIntroOffer" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "PricingConfig" ADD COLUMN "introOfferNotice" TEXT NOT NULL DEFAULT 'Introduktionstilbud — Vi evaluerer løsningen i marts 2027 og vurderer om priserne fungerer. Hvis priserne stiger får alle abonnenter selvfølgeligt besked og mulighed for at opsige abonnementet inden vi opkræver højere beløb.';
