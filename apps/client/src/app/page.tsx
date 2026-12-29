"use client";

import styles from "@/styles/Home.module.scss";
import Layout from "@/components/Layout/Layout";
import Login from "@/components/Login/Login";
import Register from "@/components/Register/Register";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { useState } from "react";

const enum FormTypes {
  LOGIN,
  REGISTER,
}

export default function Home() {
  const [formType, setFormType] = useState<FormTypes>(FormTypes.LOGIN);

  const isLogin = formType === FormTypes.LOGIN;

  const toggleFormType = () => {
    setFormType(isLogin ? FormTypes.REGISTER : FormTypes.LOGIN);
  };

  return (
    <Layout>
      <Page width="narrow">
        <div className={styles.container}>
          <PageHeader
            title={isLogin ? "Log in" : "Register"}
            meta={
              <p>
                {isLogin
                  ? "Don't have an account yet?"
                  : "Already have an account?"}{" "}
                <button
                  className={styles.toggler}
                  type="button"
                  onClick={toggleFormType}
                >
                  {isLogin ? "Register" : "Log in"}
                </button>
              </p>
            }
          />

          {isLogin ? <Login /> : <Register />}
        </div>
      </Page>
    </Layout>
  );
}
