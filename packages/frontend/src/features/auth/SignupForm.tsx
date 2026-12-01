import { type UseFormReturn, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Flex } from "#components/ui/Flex.tsx";
import { getErrorMessage, RouterInputs, unauthenticatedApi } from "../../api";
import { Alert, Center, Checkbox, Input, Select } from "#components/MUIDsfr.tsx";
import { Box, Typography } from "@mui/material";
import { Divider } from "#components/ui/Divider.tsx";
import { useAuthContext } from "../../contexts/AuthContext";
import { InputGroup } from "#components/InputGroup.tsx";
import { FullWidthButton } from "#components/FullWidthButton.tsx";
import { PasswordInput } from "#components/PasswordInput.tsx";
import { Link, useNavigate } from "@tanstack/react-router";
import { omit } from "pastable";
import { scrollToTop } from "../state-report/StateReportSummary";
import { fr } from "@codegouvfr/react-dsfr";
import { Notice } from "@codegouvfr/react-dsfr/Notice";
import { JobSelect } from "../../routes/compte";
import { searchStore } from "#components/SearchModal.tsx";
import { InfoText } from "#components/ui/InfoText.tsx";

export const SignupForm = () => {
  const form = useForm<SignupFormProps>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      service_id: "",
      newsletter: false,
      job: "",
      nom: "",
      prenom: "",
    },
  });

  const { setAuth } = useAuthContext();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: (body: RouterInputs<"/api/create-user">["body"]) =>
      unauthenticatedApi.post("/api/create-user", { body }),
  });

  const servicesQuery = useQuery({
    queryKey: ["udaps"],
    queryFn: async () => {
      const response = await unauthenticatedApi.get("/api/services");
      return response;
    },
  });

  const signup = async (values: SignupFormProps) => {
    const name = `${values.prenom} ${values.nom}`;
    const valuesWithName = { ...omit(values, ["nom", "prenom"]), name };
    const response = await mutation.mutateAsync(valuesWithName, { onError: () => scrollToTop() });
    setAuth(response as any);

    searchStore.send({ type: "setScope", scope: "my" });
    searchStore.send({ type: "setDocument", document: "constats" });

    navigate({ to: "/" });
  };

  const { errors: formErrors } = form.formState;
  const { error: mutationError } = mutation;

  return (
    <Flex flexDirection="column" px={{ lg: 0, xs: "16px" }} width={{ xs: "100%", lg: "600px" }} mx="auto">
      <Typography variant="h4" component="h1" mb="24px">
        Création de compte
      </Typography>
      <Typography fontSize="12px" color={fr.colors.decisions.text.default.grey.default} mb="32px">
        Tous les champs sont obligatoires.
      </Typography>
      <form onSubmit={form.handleSubmit(signup)}>
        {mutationError ? (
          <Alert
            sx={{
              mb: "1.5rem",
            }}
            severity="error"
            title={<Typography fontWeight="regular">{getErrorMessage(mutationError)}</Typography>}
          />
        ) : null}
        <InputGroup>
          <Input
            label="Courriel"
            hintText="prenom.nom@culture.gouv.fr"
            nativeInputProps={{
              type: "email",
              autoComplete: "username",
              ...form.register("email", {
                required: "Le courriel est requis",
                pattern: {
                  value: /\S+@\S+\.\S+/,
                  message: "Le courriel n'est pas valide",
                },
              }),
            }}
            state={formErrors.email ? "error" : undefined}
            stateRelatedMessage={formErrors.email?.message}
          />
          <SignupPasswordInput form={form} />
          <Input
            label="Nom"
            nativeInputProps={{
              ...form.register("nom", { required: "Le nom est requis" }),
            }}
            state={formErrors.nom ? "error" : undefined}
            stateRelatedMessage={formErrors.nom?.message}
          />

          <Input
            label="Prénom"
            nativeInputProps={{
              ...form.register("prenom", { required: "Le prénom est requis" }),
            }}
            state={formErrors.prenom ? "error" : undefined}
            stateRelatedMessage={formErrors.prenom?.message}
          />

          <SignupJobSelect form={form} />

          {/* <Input
            label="Fonction"
            nativeInputProps={{ ...form.register("job", { required: "La fonction est requise" }) }}
            state={formErrors.job ? "error" : undefined}
            stateRelatedMessage={formErrors.job?.message}
          /> */}
          <Select
            label="Service"
            nativeSelectProps={form.register("service_id", { required: "Le service est requis" })}
            state={formErrors.service_id ? "error" : undefined}
            stateRelatedMessage={formErrors.service_id?.message}
          >
            <option value="" disabled hidden>
              Sélectionnez un service
            </option>
            {servicesQuery.data?.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </Select>

          <Checkbox
            className={formErrors.cgu ? "fr-checkbox-group--error" : ""}
            options={[
              {
                label: (
                  <span>
                    J'ai lu et j'accepte les{" "}
                    <Link
                      className="fr-link"
                      target="_blank"
                      title="app.patrinotes.beta.gouv.fr - ouvre une nouvelle fenêtre"
                      to="/cgu"
                      style={{ textDecoration: "underline", textUnderlineOffset: 2 }}
                    >
                      conditions générales d’utilisation (CGU)
                    </Link>
                  </span>
                ),
                nativeInputProps: {
                  ...form.register("cgu", { required: true }),
                },
              },
            ]}
          />
          <Checkbox
            sx={{ mt: "16px" }}
            options={[
              {
                label: (
                  <span>
                    J’accepte de recevoir des actualités et conseils du service Patrinotes. Vous pourrez vous désabonner
                    à tout moment.
                  </span>
                ),
                nativeInputProps: {
                  ...form.register("newsletter"),
                },
              },
            ]}
          />
        </InputGroup>

        <FullWidthButton
          style={{
            marginTop: "1.5rem",
          }}
          size="large"
          type="submit"
          nativeButtonProps={{ type: "submit" }}
          disabled={mutation.isPending}
        >
          Valider
        </FullWidthButton>
      </form>

      <Divider my="40px" color="#DDDDDD" />

      <h2 className="fr-h5">Vous avez déjà un compte ?</h2>

      <FullWidthButton
        sx={{ mb: { xs: "64px", lg: "80px" } }}
        size="large"
        priority="secondary"
        linkProps={{ to: "/connexion" }}
      >
        Se connecter
      </FullWidthButton>
    </Flex>
  );
};

const SignupJobSelect = ({ form }: { form: UseFormReturn<SignupFormProps> }) => {
  const job = useWatch({ control: form.control, name: "job" });

  return (
    <Box sx={{ mb: "16px" }}>
      <JobSelect job={job} onChange={(job) => form.setValue("job", job, { shouldDirty: true })} />
      <InfoText sx={{ fontSize: "12px !important" }}>
        Votre fonction sera reportée dans les constats et comptes-rendus partagés. Vous pourrez la modifier à tout
        moment dans votre compte utilisateur.
      </InfoText>
    </Box>
  );
};

export const SignupPasswordInput = ({ form }: { form: UseFormReturn<SignupFormProps> }) => {
  const value = useWatch({ control: form.control, name: "password" });

  const hasNumber = /\d/.test(value);
  const hasUpperCase = /[A-Z]/.test(value);
  const hasLowerCase = /[a-z]/.test(value);
  const hasSpecial = /[^A-Za-z0-9]/.test(value);

  const formErrors = form.formState.errors;

  return (
    <PasswordInput
      state={formErrors.password ? "error" : undefined}
      messages={
        formErrors.password
          ? [
              {
                message: "Un chiffre",
                severity: hasNumber ? "valid" : "error",
              },
              {
                message: "Une majuscule",
                severity: hasUpperCase ? "valid" : "error",
              },
              {
                message: "Une minuscule",
                severity: hasLowerCase ? "valid" : "error",
              },
              {
                message: "Un caractère spécial",
                severity: hasSpecial ? "valid" : "error",
              },
            ]
          : []
      }
      nativeInputProps={form.register("password", {
        required: "Le mot de passe est requis",
        minLength: {
          value: 8,
          message: "Le mot de passe doit contenir au moins 8 caractères",
        },
        validate: () => {
          const isValid = hasNumber && hasUpperCase && hasLowerCase && hasSpecial;

          return isValid || "Mot de passe invalide";
        },
      })}
    />
  );
};

type SignupFormProps = RouterInputs<"/api/create-user">["body"] & { nom: string; prenom: string };
