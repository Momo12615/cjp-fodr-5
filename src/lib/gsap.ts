"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Enregistrement unique des plugins GSAP (tous gratuits depuis la 3.13).
gsap.registerPlugin(useGSAP, ScrambleTextPlugin, ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText, useGSAP };
