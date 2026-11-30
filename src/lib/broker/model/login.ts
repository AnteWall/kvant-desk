export const Broker = { Avanza: "avanza" } as const;
export type Broker = (typeof Broker)[keyof typeof Broker];

/** Brand names, the same in every language. */
export const brokerNames: Record<Broker, string> = { avanza: "Avanza" };

/** `<broker>:<customer>`. A user can be signed in to several brokers, or twice at one. */
export type LoginId = string & { readonly __brand: "LoginId" };

export type Login = {
  id: LoginId;
  broker: Broker;
  /** What the broker calls the user, for greetings. */
  name: string;
};

export const loginId = (broker: Broker, customer: string) => `${broker}:${customer}` as LoginId;
