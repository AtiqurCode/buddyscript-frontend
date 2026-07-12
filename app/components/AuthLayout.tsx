interface AuthLayoutProps {
  /** Section modifier class, e.g. "_social_login_wrapper". */
  variant: string;
  /** Decorative illustration shown alongside the form. */
  illustration: React.ReactNode;
  /** Which side the illustration sits on (form takes the other side). */
  illustrationSide: "left" | "right";
  children: React.ReactNode;
}

/** Shared frame for the login and registration screens. */
export default function AuthLayout({
  variant,
  illustration,
  illustrationSide,
  children,
}: AuthLayoutProps) {
  const image = (
    <div className="col-xl-8 col-lg-8 col-md-12 col-sm-12">{illustration}</div>
  );
  const content = (
    <div className="col-xl-4 col-lg-4 col-md-12 col-sm-12">{children}</div>
  );

  return (
    <section className={`${variant} _layout_main_wrapper`}>
      <div className="_shape_one">
        <img src="/assets/images/shape1.svg" alt="" className="_shape_img" />
        <img src="/assets/images/dark_shape.svg" alt="" className="_dark_shape" />
      </div>
      <div className="_shape_two">
        <img src="/assets/images/shape2.svg" alt="" className="_shape_img" />
        <img
          src="/assets/images/dark_shape1.svg"
          alt=""
          className="_dark_shape _dark_shape_opacity"
        />
      </div>
      <div className="_shape_three">
        <img src="/assets/images/shape3.svg" alt="" className="_shape_img" />
        <img
          src="/assets/images/dark_shape2.svg"
          alt=""
          className="_dark_shape _dark_shape_opacity"
        />
      </div>
      {/* The base stylesheet names each screen's outer wrapper "..._wrapper"
          and its inner content wrap "..._wrap" — deriving one from the
          other avoids a second prop just for that naming pattern. */}
      <div className={`${variant.replace("_wrapper", "_wrap")}`}>
        <div className="container">
          <div className="row align-items-center">
            {illustrationSide === "left" ? (
              <>
                {image}
                {content}
              </>
            ) : (
              <>
                {content}
                {image}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
