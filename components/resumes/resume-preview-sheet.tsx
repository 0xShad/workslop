"use client";

import {
  formatDisplayUrl,
  isSafeResumeUrl,
  RESUME_EXPERIENCE_TYPE_LABELS,
  type ResumeContent,
  type ResumeTemplateKey,
} from "@/lib/resumes/schema";

interface ResumePreviewSheetProps {
  content: ResumeContent;
  templateKey: ResumeTemplateKey;
  targetRole?: string;
}

function formatDateRange(startDate: string, endDate: string): string {
  const start = startDate.trim();
  const end = endDate.trim();
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} – Present`;
  if (end) return end;
  return "";
}

export function ResumePreviewSheet({
  content,
  templateKey,
  targetRole = "",
}: ResumePreviewSheetProps) {
  const isModern = templateKey === "modern-minimal";

  const contactItems: string[] = [];
  if (content.contact.location) contactItems.push(content.contact.location);
  if (content.contact.email) contactItems.push(content.contact.email);
  if (content.contact.phone) contactItems.push(content.contact.phone);

  const visibleLinks = content.contact.links.filter(
    (link) => link.url.trim().length > 0 && isSafeResumeUrl(link.url)
  );

  const visibleEducation = content.education.filter(
    (edu) =>
      edu.school.trim() ||
      edu.degree.trim() ||
      edu.field.trim() ||
      edu.graduationDate.trim() ||
      edu.honors.trim()
  );

  const visibleExperience = content.experience.filter(
    (exp) =>
      exp.title.trim() ||
      exp.organization.trim() ||
      exp.bullets.some((b) => b.trim().length > 0)
  );

  const hasAnyContent =
    Boolean(content.contact.fullName.trim()) ||
    contactItems.length > 0 ||
    visibleLinks.length > 0 ||
    Boolean(content.summary.trim()) ||
    visibleEducation.length > 0 ||
    visibleExperience.length > 0 ||
    content.skills.length > 0;

  return (
    <article
      id="resume-print-sheet"
      aria-label="Live resume preview"
      className="mx-auto w-full max-w-[816px] rounded-[20px] border border-[var(--border-hairline)] bg-white p-6 text-[#0a0a0a] shadow-[var(--shadow-card)] sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none"
      style={{
        minHeight: "min(1056px, 78vh)",
        letterSpacing: "0em",
      }}
    >
      {!hasAnyContent ? (
        <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#d5d4d2] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0a0a0a]">
            Your resume canvas is ready
          </p>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#737373]">
            Fill in your real contact details, education, projects, internships,
            and skills on the left. Every change renders live here in crisp,
            ATS-friendly print typography.
          </p>
        </div>
      ) : (
        <div className={isModern ? "space-y-6" : "space-y-5"}>
          {/* Header / Contact */}
          <header
            className={
              isModern
                ? "border-l-[3px] border-[#2563eb] pl-4"
                : "border-b border-[#0a0a0a] pb-3.5 text-center"
            }
          >
            <h1
              className={
                isModern
                  ? "text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#0a0a0a]"
                  : "text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#0a0a0a]"
              }
            >
              {content.contact.fullName || "Your Name"}
            </h1>

            {targetRole.trim() ? (
              <p
                className={
                  isModern
                    ? "mt-1 text-[13px] font-semibold text-[#2563eb]"
                    : "mt-1 text-[12.5px] font-medium text-[#404040]"
                }
              >
                {targetRole.trim()}
              </p>
            ) : null}

            {contactItems.length > 0 || visibleLinks.length > 0 ? (
              <div
                className={`mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] leading-snug text-[#404040] ${
                  isModern ? "justify-start" : "justify-center"
                }`}
              >
                {contactItems.map((item, idx) => (
                  <span key={`${item}-${idx}`} className="inline-flex items-center gap-2.5">
                    {idx > 0 ? (
                      <span aria-hidden="true" className="text-[#a3a3a3]">
                        •
                      </span>
                    ) : null}
                    <span>{item}</span>
                  </span>
                ))}

                {visibleLinks.map((link, idx) => (
                  <span
                    key={link.id}
                    className="inline-flex items-center gap-2.5"
                  >
                    {contactItems.length > 0 || idx > 0 ? (
                      <span aria-hidden="true" className="text-[#a3a3a3]">
                        •
                      </span>
                    ) : null}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        isModern
                          ? "font-medium text-[#1e40af] underline decoration-[#93c5fd] underline-offset-2"
                          : "text-[#0a0a0a] underline decoration-[#a3a3a3] underline-offset-2"
                      }
                    >
                      {link.label.trim()
                        ? `${link.label.trim()}: ${formatDisplayUrl(link.url)}`
                        : formatDisplayUrl(link.url)}
                    </a>
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          {/* Summary */}
          {content.summary.trim() ? (
            <section className="resume-print-section">
              <h2
                className={
                  isModern
                    ? "text-[11px] font-bold uppercase tracking-[0.12em] text-[#2563eb]"
                    : "border-b border-[#d5d4d2] pb-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#0a0a0a]"
                }
              >
                Summary
              </h2>
              <p className="mt-2 whitespace-pre-line text-[12px] leading-[1.55] text-[#262626]">
                {content.summary.trim()}
              </p>
            </section>
          ) : null}

          {/* Education */}
          {visibleEducation.length > 0 ? (
            <section className="resume-print-section">
              <h2
                className={
                  isModern
                    ? "text-[11px] font-bold uppercase tracking-[0.12em] text-[#2563eb]"
                    : "border-b border-[#d5d4d2] pb-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#0a0a0a]"
                }
              >
                Education
              </h2>
              <div className="mt-2.5 space-y-2.5">
                {visibleEducation.map((edu) => {
                  const degreeLine = [edu.degree.trim(), edu.field.trim()]
                    .filter(Boolean)
                    .join(" in ");

                  return (
                    <div
                      key={edu.id}
                      className="resume-print-section flex flex-col justify-between gap-0.5 sm:flex-row sm:items-baseline"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-[#0a0a0a]">
                          {edu.school.trim() || degreeLine || "Education"}
                        </p>
                        {edu.school.trim() && degreeLine ? (
                          <p className="text-[12px] text-[#404040]">
                            {degreeLine}
                          </p>
                        ) : null}
                        {edu.honors.trim() ? (
                          <p className="mt-0.5 text-[11.5px] text-[#525252]">
                            {edu.honors.trim()}
                          </p>
                        ) : null}
                      </div>
                      {edu.graduationDate.trim() ? (
                        <p className="shrink-0 text-[11.5px] font-medium text-[#525252]">
                          {edu.graduationDate.trim()}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Experience & Projects */}
          {visibleExperience.length > 0 ? (
            <section>
              <h2
                className={
                  isModern
                    ? "text-[11px] font-bold uppercase tracking-[0.12em] text-[#2563eb]"
                    : "border-b border-[#d5d4d2] pb-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#0a0a0a]"
                }
              >
                Experience &amp; Projects
              </h2>
              <div className="mt-2.5 space-y-3.5">
                {visibleExperience.map((exp) => {
                  const dateRange = formatDateRange(exp.startDate, exp.endDate);
                  const subtitleParts = [
                    exp.organization.trim(),
                    exp.location.trim(),
                  ].filter(Boolean);
                  const nonEmptyBullets = exp.bullets
                    .map((b) => b.trim())
                    .filter(Boolean);

                  return (
                    <div key={exp.id} className="resume-print-section">
                      <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-baseline">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="text-[12.5px] font-semibold text-[#0a0a0a]">
                              {exp.title.trim() || "Untitled Role"}
                            </h3>
                            <span
                              className={
                                isModern
                                  ? "rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#1e40af]"
                                  : "text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#737373]"
                              }
                            >
                              {RESUME_EXPERIENCE_TYPE_LABELS[exp.type]}
                            </span>
                          </div>
                          {subtitleParts.length > 0 ? (
                            <p className="text-[11.5px] font-medium text-[#525252]">
                              {subtitleParts.join(" · ")}
                            </p>
                          ) : null}
                        </div>

                        {dateRange ? (
                          <p className="shrink-0 text-[11.5px] font-medium text-[#525252]">
                            {dateRange}
                          </p>
                        ) : null}
                      </div>

                      {nonEmptyBullets.length > 0 ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12px] leading-[1.48] text-[#262626]">
                          {nonEmptyBullets.map((bullet, bulletIdx) => (
                            <li key={`${exp.id}-b-${bulletIdx}`}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Skills */}
          {content.skills.length > 0 ? (
            <section className="resume-print-section">
              <h2
                className={
                  isModern
                    ? "text-[11px] font-bold uppercase tracking-[0.12em] text-[#2563eb]"
                    : "border-b border-[#d5d4d2] pb-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#0a0a0a]"
                }
              >
                Skills
              </h2>
              {isModern ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {content.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-[#e3e1de] bg-[#f8f8f7] px-2.5 py-1 text-[11.5px] font-medium text-[#262626]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[12px] leading-[1.55] text-[#262626]">
                  {content.skills.join(" • ")}
                </p>
              )}
            </section>
          ) : null}
        </div>
      )}
    </article>
  );
}
