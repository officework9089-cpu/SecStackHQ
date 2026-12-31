import { motion } from "motion/react";
import { ExternalLink, Github, Maximize2, ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { Section, SectionHeading } from "@/components/common/SectionHeading";
import { GradientText } from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import AboutHero from "@/assets/academy_light.png";

interface FeaturedProject {
  id: string;
  title: string;
  category: string;
  summary: string;
  details: string;
  image: string;
  stack: string[];
  demo: string;
  github: string;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = current;
  }
  return copy;
}

function ProjectCard({
  project,
  onDetails,
  isDragging,
}: {
  project: Project;
  onDetails: (project: Project) => void;
  isDragging?: React.MutableRefObject<boolean>;
}) {
  return (
    <article
      data-project-card
      className="
        group relative flex shrink-0 flex-col justify-between overflow-hidden
        w-64 sm:w-[320px] md:w-90 lg:w-95 xl:w-97.5
        rounded-xl sm:rounded-2xl border border-slate-800/80 bg-slate-900/50
        shadow-sm transition-all duration-300
        hover:border-cyan-500/40 hover:bg-slate-900/80 hover:shadow-lg hover:shadow-cyan-950/20
      "
    >
      {/* Image */}
      <div className="relative aspect-16/10 overflow-hidden border-b border-slate-800/80 bg-slate-950">
        {project.image ? (
          <img
            src={project.image}
            alt={project.title}
            draggable={false}
            referrerPolicy="no-referrer"
            className="
              pointer-events-none h-full w-full object-cover
              transition-transform duration-500 ease-out
              group-hover:scale-105
            "
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-600">
            <i className="fas fa-image text-2xl sm:text-4xl" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent transition-opacity duration-300 group-hover:opacity-80" />

        <span
          className="
            absolute right-2.5 top-2.5 rounded-full border border-cyan-400/20
            bg-slate-950/85 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-mono
            uppercase tracking-wider text-cyan-300 backdrop-blur-md
            sm:right-3.5 sm:top-3.5 sm:px-3 sm:py-1 sm:tracking-widest
          "
        >
          {project.category}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-5 md:p-6">
        <div className="space-y-2 sm:space-y-3">
          <h3 className="line-clamp-1 text-base font-bold leading-snug tracking-tight text-white transition-colors duration-200 group-hover:text-cyan-400 sm:line-clamp-none sm:text-xl">
            {project.title}
          </h3>

          <p className="line-clamp-2 sm:line-clamp-3 text-xs sm:text-sm leading-relaxed text-slate-400">
            {project.description}
          </p>

          {project.tech.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 pt-0.5 sm:pt-1">
              {project.tech.map((tech, index) => (
                <span
                  key={`${project.id}-${tech}-${index}`}
                  className="
                    rounded-md border border-slate-700/60 bg-slate-800/70
                    px-2 py-0.5 text-[10px] sm:text-xs font-medium text-cyan-300/90
                  "
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-auto flex items-center justify-end border-t border-slate-800/70 px-3.5 py-2.5 sm:px-5 sm:py-3.5 md:px-6 md:py-4">
        {project.demo && (
          <a
            href={project.demo}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              if (isDragging?.current) e.preventDefault();
            }}
            className="
              inline-flex items-center gap-1.5 rounded-lg
              border border-cyan-500/20 bg-cyan-500/10
              px-2.5 py-1.5 sm:px-3.5 sm:py-2
              text-xs sm:text-sm font-semibold text-cyan-300
              transition-all duration-200
              hover:border-cyan-400/40 hover:bg-cyan-500/20 hover:text-white
              active:scale-[0.98]
            "
            title="View Live Demo"
            aria-label={`View ${project.title} live demo`}
          >
            <span>View Demo</span>
            <i className="fas fa-external-link-alt text-[10px] sm:text-xs transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </a>
        )}
      </div>
    </article>
  );
}