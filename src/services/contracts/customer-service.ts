import type {
  Customer,
  RegisterCustomerInput,
} from "@/types/users";

export interface CustomerService {
  list(): Promise<Customer[]>;

  register(input: RegisterCustomerInput): Promise<Pick<Customer, "mail">>;

  registerByEmployee(
    input: RegisterCustomerInput,
  ): Promise<Customer>;
}
