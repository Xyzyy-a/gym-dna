import React from "react";
import {createRoot} from "react-dom/client";
import {I18nProvider} from "@/components/i18n";
import {GymDNA} from "@/components/gym-dna";
createRoot(document.getElementById("root")!).render(<I18nProvider><GymDNA offline/></I18nProvider>);
