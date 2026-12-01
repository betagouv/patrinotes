import Button from "@codegouvfr/react-dsfr/Button";
import Tag from "@codegouvfr/react-dsfr/Tag";
import { useId, useState } from "react";
import { menuActor } from "../features/menu/menuMachine";
import { BoxProps, Typography } from "@mui/material";
import { Flex } from "./ui/Flex";

export const ChipGroup = ({
  options,
  isMulti,
  label,
  canBeEmpty = true,
  value,
  onChange,
  clauseId,
  className,
  disabled,
  headingLevel,
  ...props
}: {
  options: ChipGroupOption[];
  isMulti?: boolean;
  value?: string[];
  label?: string;
  canBeEmpty?: boolean;
  clauseId?: string;
  disabled?: boolean;
  /** Rend l'intitulé du groupe comme un titre (ex. « h2 ») plutôt que comme un simple libellé. */
  headingLevel?: "h2" | "h3";
  onChange: (values: string[]) => void;
} & Omit<BoxProps, "onChange">) => {
  const [selectedOptions, setSelectedOptions] = useState(new Set(value ?? []));
  const labelId = useId();

  const values = Object.values(options);

  if (!values.length) return null;

  const ChipGroupList = (
    <Flex
      {...props}
      gap="8px"
      mt={label ? "8px" : 0}
      flexWrap="wrap"
      // groupe de boutons bascule nommé par son intitulé
      role={label ? "group" : props.role}
      aria-labelledby={label ? labelId : props["aria-labelledby"]}
    >
      {values.map((option) => (
        <Chip
          key={option.key}
          isChecked={selectedOptions.has(option.key)}
          onCheckChange={(isChecked) => {
            if (disabled) return;
            const newSelectedOptions = new Set(selectedOptions);
            if (isChecked) {
              if (!isMulti) {
                newSelectedOptions.clear();
              }
              newSelectedOptions.add(option.key);
            } else if (selectedOptions.size > 1 || canBeEmpty) {
              newSelectedOptions.delete(option.key);
            }
            setSelectedOptions(newSelectedOptions);
            onChange?.(Array.from(newSelectedOptions));
          }}
        >
          {option.label}
        </Chip>
      ))}
    </Flex>
  );

  if (!label) return ChipGroupList;

  return (
    <Flex flexDirection="column" {...props} className={"fr-input-group"}>
      <Flex className="fr-label" alignItems="center" mb="2px">
        {/* l'intitulé n'étiquette pas un champ unique : ce n'est pas un <label> mais le nom du groupe */}
        <Typography
          component={headingLevel ?? "span"}
          id={labelId}
          fontSize="inherit"
          fontWeight="inherit"
          lineHeight="inherit"
          m="0"
        >
          {label}
        </Typography>{" "}
        {clauseId ? (
          <Button
            iconId="ri-question-line"
            type="button"
            title={`Aide : ${label}`}
            onClick={() => menuActor.send({ type: "GO_TO_CLAUSES", clause: { label, clauseId } })}
            priority="tertiary no outline"
          >
            {null}
          </Button>
        ) : null}
      </Flex>
      {ChipGroupList}
    </Flex>
  );
};

export type ChipGroupOption = {
  label: string;
  key: string;
};

export const Chip = ({
  children,
  onCheckChange,
  isChecked,
  className,
}: BoxProps & {
  isChecked?: boolean;
  className?: string;
  onCheckChange: (value: boolean) => void;
}) => {
  return (
    <Tag
      className={className}
      pressed={isChecked}
      aria-pressed={isChecked}
      nativeButtonProps={{
        onClick: () => onCheckChange(!isChecked),
        type: "button",
      }}
    >
      {children}
    </Tag>
  );
};

export const ControlledChip = ({
  children,
  onClick,
  isChecked,
}: {
  children: React.ReactNode;
  onClick: () => void;
  isChecked?: boolean;
}) => {
  return (
    <button
      className="fr-tag"
      onClick={(e) => {
        e.preventDefault();
        onClick();
      }}
      type="button"
      aria-pressed={isChecked ? true : undefined}
    >
      {children}
    </button>
  );
};
