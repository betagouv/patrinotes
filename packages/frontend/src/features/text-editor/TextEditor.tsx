import { EditorContent } from "@tiptap/react";
import { useContext, useEffect } from "react";
import { DEFAULT_TEXT_EDITOR_LABEL, TextEditorContext, textEditorAttributes } from "./TextEditorContext";
import { Box, styled } from "@mui/material";
import { fr } from "@codegouvfr/react-dsfr";

export const TextEditor = (props: {
  hasSubmitted?: boolean;
  /** Nom accessible de la zone de saisie (ex. « Contenu du compte-rendu »). */
  label?: string;
}) => {
  const { hasSubmitted, label = DEFAULT_TEXT_EDITOR_LABEL } = props;

  const { editor } = useContext(TextEditorContext);

  const isEditorActive = !!editor;

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes: textEditorAttributes(label) } });
  }, [editor, label]);

  // biome-ignore lint/correctness/useExhaustiveDependencies:
  useEffect(() => {
    if (hasSubmitted && isEditorActive) {
      editor.commands.clearContent(true);
    }
  }, [isEditorActive, hasSubmitted]);

  return (
    <Box height="100%" mt="2">
      {/* {editor && <TextEditorToolbar editor={editor} />} */}
      <StyledEditorContent editor={editor} />
    </Box>
  );
};

const StyledEditorContent = styled(EditorContent)({
  height: "100%",
  minHeight: "160px",
  "> div": {
    outline: "none",
    borderRadius: "0 !important",
    borderTopLeftRadius: "0.375rem", // to check
    borderTopRightRadius: "0.375rem",
    // repère visuel de champ de saisie, comme une zone de texte du DSFR (fine bordure + trait bas appuyé)
    border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
    boxShadow: `inset 0 -2px 0 0 ${fr.colors.decisions.border.plain.grey.default}`,
    height: "100%",
    minHeight: "160px",
    maxHeight: "100%",
    padding: "40px",
    fontSize: "13px",
    backgroundColor: "white",
    overflowY: "auto",
    ":focus-visible": {
      // focus du DSFR
      outline: "2px solid #0a76f6",
      outlineOffset: "2px",
    },
    "& em": {
      fontStyle: "italic",
    },
    "& :where(ul, ol, li)": {
      listStyle: "unset",
    },
    "& :where(ul, ol)": {
      paddingInlineStart: "1rem",
    },
    "& blockquote": {
      borderLeftWidth: "3px",
      borderColor: "gray.300",
      paddingLeft: "4",
    },
    "& a": {
      color: "purple.600",
    },
    "& code.inline": {
      rounded: "2px",
      borderWidth: "1px",
      mb: "1px",
      padding: "2px 3px 1px",
      fontFamily: "mono",
      fontSize: "0.9em",
      bg: "gray.600",
    },
  },
});
