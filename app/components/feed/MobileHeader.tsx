import { Link } from "react-router";

// Hidden by default in the base CSS, shown only below the mobile breakpoint
// — Header.tsx handles the same job at desktop widths.
export default function MobileHeader() {
  return (
    <div className="_header_mobile_menu">
      <div className="_header_mobile_menu_wrap">
        <div className="container">
          <div className="_header_mobile_menu">
            <div className="row">
              <div className="col-xl-12 col-lg-12 col-md-12 col-sm-12">
                <div className="_header_mobile_menu_top_inner">
                  <div className="_header_mobile_menu_logo">
                    <Link to="/feed" className="_mobile_logo_link">
                      <img
                        src="/assets/images/logo.svg"
                        alt="Image"
                        className="_nav_logo"
                      />
                    </Link>
                  </div>
                  <div className="_header_mobile_menu_right">
                    <form className="_header_form_grp">
                      <a href="#0" className="_header_mobile_search">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="17"
                          height="17"
                          fill="none"
                          viewBox="0 0 17 17"
                        >
                          <circle cx="7" cy="7" r="6" stroke="#666" />
                          <path
                            stroke="#666"
                            strokeLinecap="round"
                            d="M16 16l-3-3"
                          />
                        </svg>
                      </a>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
