import type {
  ChangeAccountStatusInput,
  Customer,
  CustomerRegistration,
  RegisterCustomerInput,
  UpdateCustomerInput,
} from "@/types/users";

export interface CustomerService {
  list(): Promise<Customer[]>;

  register(input: RegisterCustomerInput): Promise<CustomerRegistration>;

  registerByEmployee(input: RegisterCustomerInput): Promise<CustomerRegistration>;

  update(customerId: number, input: UpdateCustomerInput): Promise<Customer>;

  changeStatus(customerId: number, input: ChangeAccountStatusInput): Promise<Customer>;
}