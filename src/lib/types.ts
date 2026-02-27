export type RhetoricalRole = "background" | "objective" | "method" | "result" | "discussion" | "conclusion";

export interface PaperTerm {
    term: string;
    firstMention: boolean;
}

export interface PaperSection {
    id: string;
    heading: string;
    level: number;
    paragraphs: string[];
    terms: PaperTerm[];
    rhetoricalRole: RhetoricalRole;
}

export interface PaperFigure {
    id: string;
    caption: string;
    referencedInSections: string[];
}

export interface StructuredPaper {
    title: string;
    authors: string[];
    abstract: string;
    sections: PaperSection[];
    figures: PaperFigure[];
}

export interface TermDefinition {
    term: string;
    definition: string;
    firstDefinedIn: string; // section id
    usageCount: number;
    relatedTerms: string[];
}
