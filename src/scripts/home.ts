import { mountContactForm } from "./contact-form";
import { mountFileMap } from "./file-map";
import { mountHero } from "./hero";
import { mountShowcase } from "./showcase";
import { mountSolution } from "./solution";

mountContactForm();
mountSolution();
mountHero();
document.querySelectorAll<HTMLElement>("[data-showcase]").forEach(mountShowcase);
mountFileMap();
