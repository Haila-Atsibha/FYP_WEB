"use client";

import { motion } from "framer-motion";
import { Zap, ShieldCheck, Route } from "lucide-react";
import { useTranslation } from "../hooks/useTranslation";

export default function Features() {
  const { t } = useTranslation();
  const items = [
    {
      title: t("feature_1_title"),
      description: t("feature_1_desc"),
      icon: Zap,
    },
    {
      title: t("feature_2_title"),
      description: t("feature_2_desc"),
      icon: ShieldCheck,
    },
    {
      title: t("feature_3_title"),
      description: t("feature_3_desc"),
      icon: Route,
    },
  ];

  return (
    <section className="py-16 sm:py-20 bg-surface border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
            Built for trust
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-heading text-foreground tracking-tight">
            {t("feature_section_title")}
          </h2>
          <p className="mt-3 text-text-muted text-base leading-relaxed">
            {t("feature_section_subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                className="bg-background border border-border rounded-2xl p-6 hover:border-border-strong transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-primary-soft border border-primary/10 flex items-center justify-center mb-5 text-primary">
                  <Icon size={21} strokeWidth={1.8} />
                </div>
                <h3 className="text-lg font-bold font-heading text-foreground mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-text-muted leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
