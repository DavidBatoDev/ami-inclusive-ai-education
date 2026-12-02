import { useEffect, useMemo, useState } from "react";
import { MainMenu, SignInButton } from "../app/MainMenu";
import { AboutDialog, LanguageDialog, ResetDialog, ThemeDialog } from "../app/dialogs";
import type { Project } from "../contracts";
import { useProjects } from "../store/projects";
import { GALLERY, galleryItems, getTutorial, type Tutorial } from "../tutorials";
import { Icon, toast } from "../ui";
import { openExample, openProject, startTutorial } from "./actions";
import { Carousel } from "./Carousel";
import { ContentCard, NewProjectCard, ProjectCard } from "./cards";
import { CodingLabDialog } from "./dialogs/CodingLabDialog";
import { ContentDialog } from "./dialogs/ContentDialog";
import { CreateProjectDialog } from "./dialogs/CreateProjectDialog";
import { HardwareDialog } from "./dialogs/HardwareDialog";
import { ImportDialog } from "./dialogs/ImportDialog";
import { PrivacyDialog, TermsDialog } from "./dialogs/InfoDialogs";
import { ProjectsDialog } from "./dialogs/ProjectsDialog";
import { SearchDialog } from "./dialogs/SearchDialog";
import { HomeFooter } from "./Footer";
import { Hero, type HeroSlide } from "./Hero";
import { SettingsMenu } from "./SettingsMenu";
import { useNow } from "./time";
import "./home.css";

/** How many recent projects the "My Projects" row shows (View All lists every project). */
const RECENT_PROJECTS = 5;

type HomeDialog =
  | "create"
  | "projects"
  | "search"
  | "import"
  | "hardware"
  | "lab"
  | "language"
  | "theme"
  | "reset"
  | "about"
  | "terms"
  | "privacy";

function launch(id: string, run: (t: Tutorial) => void): void {
  const t = getTutorial(id);
  if (t) run(t);
  else toast("This project is not available right now.", "warning");
}

export default function HomePage() {
  const projects = useProjects();
  const now = useNow();
  const [dialog, setDialog] = useState<HomeDialog | null>(null);
  const [content, setContent] = useState<Tutorial | null>(null);
  const close = () => setDialog(null);

  useEffect(() => {
    document.title = "Codebit for micro:bit";
  }, []);

  const slides = useMemo<HeroSlide[]>(
    () => [
      {
        id: "start-here",
        title: "New? Start here!",
        cta: "Start Tutorial",
        onAction: () => launch("flashing-heart", startTutorial),
      },
      {
        id: "micro-chat",
        title: "Send messages with your micro:bit",
        cta: "Start Tutorial",
        onAction: () => launch("micro-chat", startTutorial),
      },
      { id: "hardware", title: "Behind the hardware", cta: "Watch Playlist", onAction: () => setDialog("hardware") },
      {
        id: "intro",
        title: "Intro to micro:bit",
        cta: "Start Tutorial",
        onAction: () => launch("intro-microbit", startTutorial),
      },
      {
        id: "soil",
        title: "Soil Moisture Project",
        cta: "Open Project",
        onAction: () => launch("soil-moisture", openExample),
      },
      { id: "coding-lab", title: "micro:bit Coding Lab", cta: "Show Instructions", onAction: () => setDialog("lab") },
    ],
    [],
  );

  const recent = projects.slice(0, RECENT_PROJECTS);
  const open = (p: Project) => openProject(p.id);

  return (
    <div className="mc-page home">
      <MainMenu right={<><SettingsMenu onOpenDialog={setDialog} /><SignInButton /></>} />
      <main id="homeMain" className="home-main" aria-label="Home">
        <Hero slides={slides} paused={dialog !== null || content !== null} />

        <section className="home-section home-section--projects" aria-labelledby="home-projects-title">
          <div className="home-section__header">
            <h2 id="home-projects-title" className="home-section__title">
              My Projects
            </h2>
            <button type="button" className="home-link home-section__view-all" onClick={() => setDialog("projects")}>
              View All
            </button>
            <div className="home-section__actions">
              <button type="button" className="home-tool-btn home-tool-btn--header" aria-label="Search" onClick={() => setDialog("search")}>
                <Icon name="search" size={18} />
                <span>Search</span>
              </button>
              <button type="button" className="home-tool-btn home-tool-btn--header" aria-label="Import" onClick={() => setDialog("import")}>
                <Icon name="upload" size={18} />
                <span>Import</span>
              </button>
            </div>
          </div>
          <Carousel label="My Projects">
            <NewProjectCard key="new" onClick={() => setDialog("create")} />
            {recent.map((p) => (
              <ProjectCard key={p.id} project={p} now={now} onOpen={open} />
            ))}
          </Carousel>
        </section>

        {GALLERY.map((row) => (
          <section key={row.id} className="home-section" aria-labelledby={`home-row-${row.id}`}>
            <div className="home-section__header">
              <h2 id={`home-row-${row.id}`} className="home-section__title">
                {row.title}
              </h2>
            </div>
            <Carousel label={row.title}>
              {galleryItems(row).map((t) => (
                <ContentCard key={t.id} item={t} onOpen={setContent} />
              ))}
            </Carousel>
          </section>
        ))}

        <HomeFooter onOpenDialog={setDialog} />
      </main>

      <CreateProjectDialog open={dialog === "create"} onClose={close} />
      <ProjectsDialog open={dialog === "projects"} onClose={close} onNewProject={() => setDialog("create")} />
      <SearchDialog open={dialog === "search"} onClose={close} onOpenContent={setContent} />
      <ImportDialog open={dialog === "import"} onClose={close} />
      <HardwareDialog open={dialog === "hardware"} onClose={close} onTry={setContent} />
      <CodingLabDialog open={dialog === "lab"} onClose={close} />
      <ContentDialog item={content} onClose={() => setContent(null)} />
      <LanguageDialog open={dialog === "language"} onClose={close} />
      <ThemeDialog open={dialog === "theme"} onClose={close} />
      <ResetDialog open={dialog === "reset"} onClose={close} />
      <AboutDialog open={dialog === "about"} onClose={close} />
      <TermsDialog open={dialog === "terms"} onClose={close} />
      <PrivacyDialog open={dialog === "privacy"} onClose={close} />
    </div>
  );
}
