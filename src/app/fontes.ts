import { Anybody, Hanken_Grotesk } from "next/font/google";

export const titulo = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--letra-titulo", display: "swap" });
export const texto = Hanken_Grotesk({ subsets: ["latin"], variable: "--letra-texto", display: "swap" });
