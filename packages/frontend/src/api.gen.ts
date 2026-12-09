export namespace Schemas {
  // <Schemas>
  // </Schemas>
}

export namespace Endpoints {
  // <Endpoints>

  export type get_Health = {
    method: "GET";
    path: "/health";
    parameters: never;
    response: unknown;
  };
  export type get_Healthready = {
    method: "GET";
    path: "/health/ready";
    parameters: never;
    response: unknown;
  };
  export type get_Apiauthconfig = {
    method: "GET";
    path: "/api/auth/config";
    parameters: never;
    response: { proconnect: boolean };
  };
  export type get_Apiauthproconnectauthorize = {
    method: "GET";
    path: "/api/auth/proconnect/authorize";
    parameters: never;
    response: { url: string; state: string };
  };
  export type post_Apiauthproconnectcallback = {
    method: "POST";
    path: "/api/auth/proconnect/callback";
    parameters: {
      body: { code: string; state: string };
    };
    response:
      | {
          status: "logged-in";
          user: {
            id: string;
            name: string;
            service_id: string;
            service: {
              id: string;
              department: string;
              completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
              name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
            };
            job: string | Schemas.null | Array<string | Schemas.null>;
          };
          accessToken: string;
          refreshToken: string;
          expiresAt: string;
        }
      | {
          status: "signup-required";
          signupToken: string;
          email: string;
          givenName: string | Schemas.null | Array<string | Schemas.null>;
          usualName: string | Schemas.null | Array<string | Schemas.null>;
          provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
          canCreateAccount: boolean;
        }
      | Array<
          | {
              status: "logged-in";
              user: {
                id: string;
                name: string;
                service_id: string;
                service: {
                  id: string;
                  department: string;
                  completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
                  name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                };
                job: string | Schemas.null | Array<string | Schemas.null>;
              };
              accessToken: string;
              refreshToken: string;
              expiresAt: string;
            }
          | {
              status: "signup-required";
              signupToken: string;
              email: string;
              givenName: string | Schemas.null | Array<string | Schemas.null>;
              usualName: string | Schemas.null | Array<string | Schemas.null>;
              provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
              canCreateAccount: boolean;
            }
        >;
  };
  export type post_ApiauthmagicLink = {
    method: "POST";
    path: "/api/auth/magic-link";
    parameters: {
      body: { email: string };
    };
    response: { message: string };
  };
  export type post_ApiauthmagicLinkverify = {
    method: "POST";
    path: "/api/auth/magic-link/verify";
    parameters: {
      body: Partial<{ token: string; email: string; code: string }>;
    };
    response:
      | {
          status: "logged-in";
          user: {
            id: string;
            name: string;
            service_id: string;
            service: {
              id: string;
              department: string;
              completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
              name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
            };
            job: string | Schemas.null | Array<string | Schemas.null>;
          };
          accessToken: string;
          refreshToken: string;
          expiresAt: string;
        }
      | {
          status: "signup-required";
          signupToken: string;
          email: string;
          givenName: string | Schemas.null | Array<string | Schemas.null>;
          usualName: string | Schemas.null | Array<string | Schemas.null>;
          provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
          canCreateAccount: boolean;
        }
      | Array<
          | {
              status: "logged-in";
              user: {
                id: string;
                name: string;
                service_id: string;
                service: {
                  id: string;
                  department: string;
                  completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
                  name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                };
                job: string | Schemas.null | Array<string | Schemas.null>;
              };
              accessToken: string;
              refreshToken: string;
              expiresAt: string;
            }
          | {
              status: "signup-required";
              signupToken: string;
              email: string;
              givenName: string | Schemas.null | Array<string | Schemas.null>;
              usualName: string | Schemas.null | Array<string | Schemas.null>;
              provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
              canCreateAccount: boolean;
            }
        >;
  };
  export type post_ApiauthlinkAccount = {
    method: "POST";
    path: "/api/auth/link-account";
    parameters: {
      body: { signupToken: string; email: string; code: string };
    };
    response:
      | {
          status: "logged-in";
          user: {
            id: string;
            name: string;
            service_id: string;
            service: {
              id: string;
              department: string;
              completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
              name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
            };
            job: string | Schemas.null | Array<string | Schemas.null>;
          };
          accessToken: string;
          refreshToken: string;
          expiresAt: string;
        }
      | {
          status: "signup-required";
          signupToken: string;
          email: string;
          givenName: string | Schemas.null | Array<string | Schemas.null>;
          usualName: string | Schemas.null | Array<string | Schemas.null>;
          provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
          canCreateAccount: boolean;
        }
      | Array<
          | {
              status: "logged-in";
              user: {
                id: string;
                name: string;
                service_id: string;
                service: {
                  id: string;
                  department: string;
                  completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
                  name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                };
                job: string | Schemas.null | Array<string | Schemas.null>;
              };
              accessToken: string;
              refreshToken: string;
              expiresAt: string;
            }
          | {
              status: "signup-required";
              signupToken: string;
              email: string;
              givenName: string | Schemas.null | Array<string | Schemas.null>;
              usualName: string | Schemas.null | Array<string | Schemas.null>;
              provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
              canCreateAccount: boolean;
            }
        >;
  };
  export type post_Apiauthsignup = {
    method: "POST";
    path: "/api/auth/signup";
    parameters: {
      body: { signupToken: string; name: string; job: string; service_id: string; newsletter: boolean; cgu: boolean };
    };
    response:
      | {
          status: "logged-in";
          user: {
            id: string;
            name: string;
            service_id: string;
            service: {
              id: string;
              department: string;
              completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
              name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
            };
            job: string | Schemas.null | Array<string | Schemas.null>;
          };
          accessToken: string;
          refreshToken: string;
          expiresAt: string;
        }
      | {
          status: "signup-required";
          signupToken: string;
          email: string;
          givenName: string | Schemas.null | Array<string | Schemas.null>;
          usualName: string | Schemas.null | Array<string | Schemas.null>;
          provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
          canCreateAccount: boolean;
        }
      | Array<
          | {
              status: "logged-in";
              user: {
                id: string;
                name: string;
                service_id: string;
                service: {
                  id: string;
                  department: string;
                  completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
                  name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                };
                job: string | Schemas.null | Array<string | Schemas.null>;
              };
              accessToken: string;
              refreshToken: string;
              expiresAt: string;
            }
          | {
              status: "signup-required";
              signupToken: string;
              email: string;
              givenName: string | Schemas.null | Array<string | Schemas.null>;
              usualName: string | Schemas.null | Array<string | Schemas.null>;
              provider: "proconnect" | "magic_link" | Array<"proconnect" | "magic_link">;
              canCreateAccount: boolean;
            }
        >;
  };
  export type post_ApirefreshToken = {
    method: "POST";
    path: "/api/refresh-token";
    parameters: {
      body: { refreshToken: string };
    };
    response: {
      user: {
        id: string;
        name: string;
        service_id: string;
        service: {
          id: string;
          department: string;
          completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
          name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
          courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        };
        job: string | Schemas.null | Array<string | Schemas.null>;
      };
      accessToken: string;
      refreshToken: string;
      expiresAt: string;
    };
  };
  export type post_Apiauthlogout = {
    method: "POST";
    path: "/api/auth/logout";
    parameters: {
      body: { refreshToken: string };
    };
    response: { proConnectLogoutUrl: string | Schemas.null | Array<string | Schemas.null> };
  };
  export type post_ApichangeService = {
    method: "POST";
    path: "/api/change-service";
    parameters: {
      body: { service_id: string };
    };
    response: { message: string };
  };
  export type get_ApicreatedAt = {
    method: "GET";
    path: "/api/created-at";
    parameters: never;
    response: { createdAt: string | Schemas.null | Array<string | Schemas.null> };
  };
  export type get_Apiservices = {
    method: "GET";
    path: "/api/services";
    parameters: never;
    response: Array<{
      id: string;
      department: string;
      completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
      name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
    }>;
  };
  export type get_ApiuploadattachmentpresignedUrl = {
    method: "GET";
    path: "/api/upload/attachment/presigned-url";
    parameters: {
      query: { filePath: string; contentType: string; size: number };
    };
    response: { url: string };
  };
  export type get_Apiuploadattachment = {
    method: "GET";
    path: "/api/upload/attachment";
    parameters: never;
    response: unknown;
  };
  export type get_Apiuploadattachmentsize = {
    method: "GET";
    path: "/api/upload/attachment/size";
    parameters: never;
    response: unknown;
  };
  export type post_ApipdfreportuploadUrl = {
    method: "POST";
    path: "/api/pdf/report/upload-url";
    parameters: {
      body: { reportId: string; size: number };
    };
    response: { uploadUrl: string; pdfPath: string };
  };
  export type post_ApipdfstateReportlogDownload = {
    method: "POST";
    path: "/api/pdf/state-report/log-download";
    parameters: {
      body: { stateReportId: string };
    };
    response: { ok: boolean };
  };
  export type post_ApipdfstateReportshareLink = {
    method: "POST";
    path: "/api/pdf/state-report/share-link";
    parameters: {
      body: { stateReportId: string; pdfPath: string };
    };
    response: { url: string };
  };
  export type post_Apipdfreport = {
    method: "POST";
    path: "/api/pdf/report";
    parameters: {
      body: { pdfPath: string; pdfSize?: number | undefined; reportId: string; recipients: string };
    };
    response: string;
  };
  export type get_Apipdfreport = {
    method: "GET";
    path: "/api/pdf/report";
    parameters: {
      query: { reportId: string };
    };
    response: unknown;
  };
  export type get_ApipdfstateReport = {
    method: "GET";
    path: "/api/pdf/state-report";
    parameters: {
      query: { stateReportId: string };
    };
    response: unknown;
  };
  export type post_ApipdfstateReport = {
    method: "POST";
    path: "/api/pdf/state-report";
    parameters: {
      body: {
        needValidation?: boolean | undefined;
        validationEmail?: string | undefined;
        pdfPath: string;
        pdfSize?: number | undefined;
        stateReportId: string;
        stateReportIds?: Array<string> | undefined;
        recipients: string;
        alerts?:
          | Array<{
              id: string;
              alert: string | Schemas.null | Array<string | Schemas.null>;
              commentaires: string | Schemas.null | Array<string | Schemas.null>;
              show_in_report: boolean | number | Schemas.null | Array<boolean | number | Schemas.null>;
              mandatory_emails: string | Schemas.null | Array<string | Schemas.null>;
              additional_emails: string | Schemas.null | Array<string | Schemas.null>;
              objet_ou_mobilier: string | Schemas.null | Array<string | Schemas.null>;
              objet_ou_mobilier_name: string | Schemas.null | Array<string | Schemas.null>;
              probleme: string | Schemas.null | Array<string | Schemas.null>;
              should_send: boolean | number | Schemas.null | Array<boolean | number | Schemas.null>;
            }>
          | undefined;
      };
    };
    response: string;
  };
  export type post_ApipdfstateReportuploadUrl = {
    method: "POST";
    path: "/api/pdf/state-report/upload-url";
    parameters: {
      body: { stateReportId: string; size: number };
    };
    response: { uploadUrl: string; pdfPath: string };
  };
  export type get_ApistateReportobjetsImages = {
    method: "GET";
    path: "/api/state-report/objets-images";
    parameters: {
      query: { references: string };
    };
    response: Array<{
      id: string;
      reference?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      url?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      dept_number?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      label?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      copyright?: string | Schemas.null | Array<string | Schemas.null> | undefined;
    }>;
  };
  export type get_ApistateReportprevious = {
    method: "GET";
    path: "/api/state-report/previous";
    parameters: {
      query: { referencePop: string };
    };
    response: Array<{
      id: string;
      created_at?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      nature_visite?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      redacted_by?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      titre_edifice?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      pdf_size?: number | Schemas.null | Array<number | Schemas.null> | undefined;
      service_id?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      service_name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      up_id?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      up_intitule?: string | Schemas.null | Array<string | Schemas.null> | undefined;
    }>;
  };
  export type get_Apiupmonument = {
    method: "GET";
    path: "/api/up/monument";
    parameters: {
      query: { reference: string };
    };
    response: {
      tree:
        | {
            rootId: string;
            ups: Array<{
              id: string;
              identifiant?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              intitule: string;
              intituleComplet?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              referenceMerimee?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              niveau?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              protection?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              typeImmeuble?: string | Schemas.null | Array<string | Schemas.null> | undefined;
              autresAppellations: Array<string>;
              adresse?:
                | Partial<{
                    rue: string | Schemas.null | Array<string | Schemas.null>;
                    commune: string | Schemas.null | Array<string | Schemas.null>;
                    communeCodeInsee: string | Schemas.null | Array<string | Schemas.null>;
                    departementCode: string | Schemas.null | Array<string | Schemas.null>;
                  }>
                | Schemas.null
                | Array<
                    | Partial<{
                        rue: string | Schemas.null | Array<string | Schemas.null>;
                        commune: string | Schemas.null | Array<string | Schemas.null>;
                        communeCodeInsee: string | Schemas.null | Array<string | Schemas.null>;
                        departementCode: string | Schemas.null | Array<string | Schemas.null>;
                      }>
                    | Schemas.null
                  >
                | undefined;
              coordonnees?:
                | { latitude: number; longitude: number }
                | Schemas.null
                | Array<{ latitude: number; longitude: number } | Schemas.null>
                | undefined;
              enfantsIds: Array<string>;
              complete: boolean;
            }>;
          }
        | Schemas.null
        | Array<
            | {
                rootId: string;
                ups: Array<{
                  id: string;
                  identifiant?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  intitule: string;
                  intituleComplet?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  referenceMerimee?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  niveau?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  protection?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  typeImmeuble?: string | Schemas.null | Array<string | Schemas.null> | undefined;
                  autresAppellations: Array<string>;
                  adresse?:
                    | Partial<{
                        rue: string | Schemas.null | Array<string | Schemas.null>;
                        commune: string | Schemas.null | Array<string | Schemas.null>;
                        communeCodeInsee: string | Schemas.null | Array<string | Schemas.null>;
                        departementCode: string | Schemas.null | Array<string | Schemas.null>;
                      }>
                    | Schemas.null
                    | Array<
                        | Partial<{
                            rue: string | Schemas.null | Array<string | Schemas.null>;
                            commune: string | Schemas.null | Array<string | Schemas.null>;
                            communeCodeInsee: string | Schemas.null | Array<string | Schemas.null>;
                            departementCode: string | Schemas.null | Array<string | Schemas.null>;
                          }>
                        | Schemas.null
                      >
                    | undefined;
                  coordonnees?:
                    | { latitude: number; longitude: number }
                    | Schemas.null
                    | Array<{ latitude: number; longitude: number } | Schemas.null>
                    | undefined;
                  enfantsIds: Array<string>;
                  complete: boolean;
                }>;
              }
            | Schemas.null
          >;
    };
  };
  export type post_ApimonumentAlertsend = {
    method: "POST";
    path: "/api/monument-alert/send";
    parameters: {
      body: { id: string };
    };
    response: {
      status: "sent" | "pending" | "not_sent" | Array<"sent" | "pending" | "not_sent">;
      sentAt?: string | undefined;
    };
  };
  export type get_ApiconstatValidationToken = {
    method: "GET";
    path: "/api/constat-validation/{token}";
    parameters: {
      path: { token: string };
    };
    response: Partial<{
      stateReport: Partial<{
        id: string | Schemas.null | Array<string | Schemas.null>;
        titre_edifice: string | Schemas.null | Array<string | Schemas.null>;
        commune: string | Schemas.null | Array<string | Schemas.null>;
        date_visite: string | Schemas.null | Array<string | Schemas.null>;
      }>;
      pdfUrl: string;
      status: string | Schemas.null | Array<string | Schemas.null>;
      decidedAt: string | Schemas.null | Array<string | Schemas.null>;
    }>;
  };
  export type get_ApiconstatValidationTokenpdf = {
    method: "GET";
    path: "/api/constat-validation/{token}/pdf";
    parameters: {
      path: { token: string };
    };
    response: unknown;
  };
  export type post_ApiconstatValidationTokenaccept = {
    method: "POST";
    path: "/api/constat-validation/{token}/accept";
    parameters: {
      path: { token: string };

      body: Partial<{ comment: string }>;
    };
    response: { message: string };
  };
  export type post_ApiconstatValidationTokendecline = {
    method: "POST";
    path: "/api/constat-validation/{token}/decline";
    parameters: {
      path: { token: string };

      body: { comment: string };
    };
    response: { message: string };
  };
  export type post_ApiuploadData = {
    method: "POST";
    path: "/api/upload-data";
    parameters: {
      body: {
        op_id: number;
        tx_id?: number | Schemas.null | Array<number | Schemas.null> | undefined;
        id: string;
        type: string;
        op: string;
        data?: unknown | undefined;
      };
    };
    response: unknown;
  };
  export type get_ApiadmindocumentsByUser = {
    method: "GET";
    path: "/api/admin/documents-by-user";
    parameters: {
      query: Partial<{
        kind: "constats" | "reports" | Array<"constats" | "reports">;
        page: number;
        limit: number;
        search: string;
        sortBy:
          | "name"
          | "email"
          | "job"
          | "service"
          | "createdCount"
          | "sentCount"
          | "downloadedCount"
          | "oldestUnsent"
          | Array<
              "name" | "email" | "job" | "service" | "createdCount" | "sentCount" | "downloadedCount" | "oldestUnsent"
            >;
        sortDir: "asc" | "desc" | Array<"asc" | "desc">;
      }>;
    };
    response: {
      rows: Array<{
        id: string;
        name: string;
        email: string;
        job: string | Schemas.null | Array<string | Schemas.null>;
        serviceId: string;
        serviceName: string | Schemas.null | Array<string | Schemas.null>;
        createdCount: number;
        sentCount: number;
        downloadedCount: number;
        oldestUnsent: string | Schemas.null | Array<string | Schemas.null>;
      }>;
      total: number;
      page: number;
      limit: number;
      downloadTrackingSince: string | Schemas.null | Array<string | Schemas.null>;
    };
  };
  export type get_ApiadmindocumentsByUserexport = {
    method: "GET";
    path: "/api/admin/documents-by-user/export";
    parameters: {
      query: Partial<{ kind: "constats" | "reports" | Array<"constats" | "reports">; search: string }>;
    };
    response: Array<{
      id: string;
      name: string;
      email: string;
      job: string | Schemas.null | Array<string | Schemas.null>;
      serviceId: string;
      serviceName: string | Schemas.null | Array<string | Schemas.null>;
      createdCount: number;
      sentCount: number;
      downloadedCount: number;
      oldestUnsent: string | Schemas.null | Array<string | Schemas.null>;
    }>;
  };
  export type get_Apiadminme = {
    method: "GET";
    path: "/api/admin/me";
    parameters: never;
    response: {
      id: string;
      name: string;
      service_id: string;
      service: {
        id: string;
        department: string;
        completeCoords?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        visible?: boolean | Schemas.null | Array<boolean | Schemas.null> | undefined;
        name?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        address?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        zipCode?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        city?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        phone?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        email?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        marianne_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        drac_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        dept_numbers?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        service_text?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_crmh?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_caoa?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_dreal?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_sra?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_udap?: string | Schemas.null | Array<string | Schemas.null> | undefined;
        courriel_ofb?: string | Schemas.null | Array<string | Schemas.null> | undefined;
      };
      job: string | Schemas.null | Array<string | Schemas.null>;
    };
  };
  export type get_Apiadminwhitelist = {
    method: "GET";
    path: "/api/admin/whitelist";
    parameters: {
      query: Partial<{
        page: number;
        limit: number;
        search: string;
        sortBy:
          | "email"
          | "createdAt"
          | "hasUser"
          | "lastCreatedStateReport"
          | "lastFinishedStateReport"
          | Array<"email" | "createdAt" | "hasUser" | "lastCreatedStateReport" | "lastFinishedStateReport">;
        sortDir: "asc" | "desc" | Array<"asc" | "desc">;
      }>;
    };
    response: {
      data: Array<{
        email: string;
        createdAt: string;
        hasUser: boolean;
        lastCreatedStateReport: string | Schemas.null | Array<string | Schemas.null>;
        lastFinishedStateReport: string | Schemas.null | Array<string | Schemas.null>;
      }>;
      total: number;
      page: number;
      limit: number;
    };
  };
  export type post_Apiadminwhitelist = {
    method: "POST";
    path: "/api/admin/whitelist";
    parameters: {
      body: { email: string };
    };
    response: { email: string };
  };
  export type delete_Apiadminwhitelist = {
    method: "DELETE";
    path: "/api/admin/whitelist";
    parameters: {
      body: { email: string };
    };
    response: { message: string };
  };
  export type get_Apiadminwhitelistexport = {
    method: "GET";
    path: "/api/admin/whitelist/export";
    parameters: never;
    response: Array<{ email: string; createdAt: string }>;
  };
  export type get_Apiadminusersexport = {
    method: "GET";
    path: "/api/admin/users/export";
    parameters: {
      query: Partial<{ search: string }>;
    };
    response: Array<{
      id: string;
      name: string;
      email: string;
      job: string | Schemas.null | Array<string | Schemas.null>;
      serviceId: string;
      serviceName: string | Schemas.null | Array<string | Schemas.null>;
      serviceDepartment: string | Schemas.null | Array<string | Schemas.null>;
      role: string | Schemas.null | Array<string | Schemas.null>;
      createdAt: string;
    }>;
  };
  export type get_Apiadminusers = {
    method: "GET";
    path: "/api/admin/users";
    parameters: {
      query: Partial<{
        page: number;
        limit: number;
        search: string;
        sortBy:
          | "name"
          | "email"
          | "job"
          | "service"
          | "department"
          | "role"
          | "createdAt"
          | Array<"name" | "email" | "job" | "service" | "department" | "role" | "createdAt">;
        sortDir: "asc" | "desc" | Array<"asc" | "desc">;
      }>;
    };
    response: {
      users: Array<{
        id: string;
        name: string;
        email: string;
        job: string | Schemas.null | Array<string | Schemas.null>;
        serviceId: string;
        serviceName: string | Schemas.null | Array<string | Schemas.null>;
        serviceDepartment: string | Schemas.null | Array<string | Schemas.null>;
        role: string | Schemas.null | Array<string | Schemas.null>;
        createdAt: string;
      }>;
      total: number;
      page: number;
      limit: number;
    };
  };
  export type get_Apistatspublic = {
    method: "GET";
    path: "/api/stats/public";
    parameters: {
      query: Partial<{ from: string; to: string }>;
    };
    response: {
      totalConstats: number;
      totalReports: number;
      sentConstats: number;
      sentReports: number;
      totalUsers: number;
      agentUsers: number;
      authorizedAgents: number;
      usersWithNoDocuments: number;
      activeUsersInPeriod: number;
      deployedUdapCount: number;
      deployedCrmhCount: number;
      downloadedConstatsInPeriod: number;
      downloadedNotSentConstatsInPeriod: number;
      downloadTrackingSince: string | Schemas.null | Array<string | Schemas.null>;
      periodFrom: string;
      periodTo: string;
    };
  };
  export type get_Apistatsaccounts = {
    method: "GET";
    path: "/api/stats/accounts";
    parameters: {
      query: Partial<{ from: string; to: string }>;
    };
    response: Array<{ month: string; year: number; count: number }>;
  };
  export type get_Apistatsdocuments = {
    method: "GET";
    path: "/api/stats/documents";
    parameters: {
      query: Partial<{ from: string; to: string }>;
    };
    response: Array<{
      month: string;
      year: number;
      totalReports: number;
      totalStateReports: number;
      sentReports: number;
      sentStateReports: number;
    }>;
  };
  export type get_Apistatsadmin = {
    method: "GET";
    path: "/api/stats/admin";
    parameters: never;
    response: {
      constatsByService: Array<{
        serviceId: string;
        serviceName: string | Schemas.null | Array<string | Schemas.null>;
        sentConstats: number;
        downloadedConstats: number;
        usedConstats: number;
        totalConstats: number;
      }>;
      abandonedConstats: number;
      abandonedDownloadedConstats: number;
      abandonedReports: number;
      totalConstats: number;
      totalReports: number;
      totalUsers: number;
    };
  };
  export type get_Apistatsudap = {
    method: "GET";
    path: "/api/stats/udap";
    parameters: never;
    response: Array<{
      department: string;
      totalStateReports: number;
      sentStateReports: number;
      totalReports: number;
      sentReports: number;
      usersCount: number;
    }>;
  };
  export type get_Apistatscrmh = {
    method: "GET";
    path: "/api/stats/crmh";
    parameters: never;
    response: Array<{
      region: string;
      totalStateReports: number;
      sentStateReports: number;
      totalReports: number;
      sentReports: number;
      usersCount: number;
    }>;
  };
  export type get_Apistatsjobs = {
    method: "GET";
    path: "/api/stats/jobs";
    parameters: never;
    response: Array<{ job: string | Schemas.null | Array<string | Schemas.null>; count: number }>;
  };
  export type get_AttachmentIdFilename_ = {
    method: "GET";
    path: "/attachment/{id}/{filename}?";
    parameters: {
      path: { id: string; filename: string };
    };
    response: unknown;
  };

  // </Endpoints>
}

// <EndpointByMethod>
export type EndpointByMethod = {
  get: {
    "/health": Endpoints.get_Health;
    "/health/ready": Endpoints.get_Healthready;
    "/api/auth/config": Endpoints.get_Apiauthconfig;
    "/api/auth/proconnect/authorize": Endpoints.get_Apiauthproconnectauthorize;
    "/api/created-at": Endpoints.get_ApicreatedAt;
    "/api/services": Endpoints.get_Apiservices;
    "/api/upload/attachment/presigned-url": Endpoints.get_ApiuploadattachmentpresignedUrl;
    "/api/upload/attachment": Endpoints.get_Apiuploadattachment;
    "/api/upload/attachment/size": Endpoints.get_Apiuploadattachmentsize;
    "/api/pdf/report": Endpoints.get_Apipdfreport;
    "/api/pdf/state-report": Endpoints.get_ApipdfstateReport;
    "/api/state-report/objets-images": Endpoints.get_ApistateReportobjetsImages;
    "/api/state-report/previous": Endpoints.get_ApistateReportprevious;
    "/api/up/monument": Endpoints.get_Apiupmonument;
    "/api/constat-validation/{token}": Endpoints.get_ApiconstatValidationToken;
    "/api/constat-validation/{token}/pdf": Endpoints.get_ApiconstatValidationTokenpdf;
    "/api/admin/documents-by-user": Endpoints.get_ApiadmindocumentsByUser;
    "/api/admin/documents-by-user/export": Endpoints.get_ApiadmindocumentsByUserexport;
    "/api/admin/me": Endpoints.get_Apiadminme;
    "/api/admin/whitelist": Endpoints.get_Apiadminwhitelist;
    "/api/admin/whitelist/export": Endpoints.get_Apiadminwhitelistexport;
    "/api/admin/users/export": Endpoints.get_Apiadminusersexport;
    "/api/admin/users": Endpoints.get_Apiadminusers;
    "/api/stats/public": Endpoints.get_Apistatspublic;
    "/api/stats/accounts": Endpoints.get_Apistatsaccounts;
    "/api/stats/documents": Endpoints.get_Apistatsdocuments;
    "/api/stats/admin": Endpoints.get_Apistatsadmin;
    "/api/stats/udap": Endpoints.get_Apistatsudap;
    "/api/stats/crmh": Endpoints.get_Apistatscrmh;
    "/api/stats/jobs": Endpoints.get_Apistatsjobs;
    "/attachment/{id}/{filename}?": Endpoints.get_AttachmentIdFilename_;
  };
  post: {
    "/api/auth/proconnect/callback": Endpoints.post_Apiauthproconnectcallback;
    "/api/auth/magic-link": Endpoints.post_ApiauthmagicLink;
    "/api/auth/magic-link/verify": Endpoints.post_ApiauthmagicLinkverify;
    "/api/auth/link-account": Endpoints.post_ApiauthlinkAccount;
    "/api/auth/signup": Endpoints.post_Apiauthsignup;
    "/api/refresh-token": Endpoints.post_ApirefreshToken;
    "/api/auth/logout": Endpoints.post_Apiauthlogout;
    "/api/change-service": Endpoints.post_ApichangeService;
    "/api/pdf/report/upload-url": Endpoints.post_ApipdfreportuploadUrl;
    "/api/pdf/state-report/log-download": Endpoints.post_ApipdfstateReportlogDownload;
    "/api/pdf/state-report/share-link": Endpoints.post_ApipdfstateReportshareLink;
    "/api/pdf/report": Endpoints.post_Apipdfreport;
    "/api/pdf/state-report": Endpoints.post_ApipdfstateReport;
    "/api/pdf/state-report/upload-url": Endpoints.post_ApipdfstateReportuploadUrl;
    "/api/monument-alert/send": Endpoints.post_ApimonumentAlertsend;
    "/api/constat-validation/{token}/accept": Endpoints.post_ApiconstatValidationTokenaccept;
    "/api/constat-validation/{token}/decline": Endpoints.post_ApiconstatValidationTokendecline;
    "/api/upload-data": Endpoints.post_ApiuploadData;
    "/api/admin/whitelist": Endpoints.post_Apiadminwhitelist;
  };
  delete: {
    "/api/admin/whitelist": Endpoints.delete_Apiadminwhitelist;
  };
};

// </EndpointByMethod>

// <EndpointByMethod.Shorthands>
export type GetEndpoints = EndpointByMethod["get"];
export type PostEndpoints = EndpointByMethod["post"];
export type DeleteEndpoints = EndpointByMethod["delete"];
export type AllEndpoints = EndpointByMethod[keyof EndpointByMethod];
// </EndpointByMethod.Shorthands>

// <ApiClientTypes>
export type EndpointParameters = {
  body?: unknown;
  query?: Record<string, unknown>;
  header?: Record<string, unknown>;
  path?: Record<string, unknown>;
};

export type MutationMethod = "post" | "put" | "patch" | "delete";
export type Method = "get" | "head" | MutationMethod;

export type DefaultEndpoint = {
  parameters?: EndpointParameters | undefined;
  response: unknown;
};

export type Endpoint<TConfig extends DefaultEndpoint = DefaultEndpoint> = {
  operationId: string;
  method: Method;
  path: string;
  parameters?: TConfig["parameters"];
  meta: {
    alias: string;
    hasParameters: boolean;
    areParametersRequired: boolean;
  };
  response: TConfig["response"];
};

type Fetcher = (
  method: Method,
  url: string,
  parameters?: EndpointParameters | undefined,
) => Promise<Endpoint["response"]>;

type RequiredKeys<T> = {
  [P in keyof T]-?: undefined extends T[P] ? never : P;
}[keyof T];

type MaybeOptionalArg<T> = RequiredKeys<T> extends never ? [config?: T] : [config: T];

// </ApiClientTypes>

// <ApiClient>
export class ApiClient {
  baseUrl: string = "";

  constructor(public fetcher: Fetcher) {}

  setBaseUrl(baseUrl: string) {
    this.baseUrl = baseUrl;
    return this;
  }

  // <ApiClient.get>
  get<Path extends keyof GetEndpoints, TEndpoint extends GetEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<TEndpoint["parameters"]>
  ): Promise<TEndpoint["response"]> {
    return this.fetcher("get", this.baseUrl + path, params[0]);
  }
  // </ApiClient.get>

  // <ApiClient.post>
  post<Path extends keyof PostEndpoints, TEndpoint extends PostEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<TEndpoint["parameters"]>
  ): Promise<TEndpoint["response"]> {
    return this.fetcher("post", this.baseUrl + path, params[0]);
  }
  // </ApiClient.post>

  // <ApiClient.delete>
  delete<Path extends keyof DeleteEndpoints, TEndpoint extends DeleteEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<TEndpoint["parameters"]>
  ): Promise<TEndpoint["response"]> {
    return this.fetcher("delete", this.baseUrl + path, params[0]);
  }
  // </ApiClient.delete>
}

export function createApiClient(fetcher: Fetcher, baseUrl?: string) {
  return new ApiClient(fetcher).setBaseUrl(baseUrl ?? "");
}

/**
 Example usage:
 const api = createApiClient((method, url, params) =>
   fetch(url, { method, body: JSON.stringify(params) }).then((res) => res.json()),
 );
 api.get("/users").then((users) => console.log(users));
 api.post("/users", { body: { name: "John" } }).then((user) => console.log(user));
 api.put("/users/:id", { path: { id: 1 }, body: { name: "John" } }).then((user) => console.log(user));
*/

// </ApiClient
