import React from "react";
import { Carousel, Container, Badge } from "react-bootstrap";


function AdvanceSearch() {
     return (
        <>
                    {/* Search Bar */}
                    <Container className="d-flex justify-content-center mb-2 mt-2" style={{padding:"20px"}}>
                      <input
                        type="text"
                        className="form-control w-50 me-2"
                        placeholder="Search here..."
                      />
                      <button className="btn btn-primary">Advance Search</button>
                    </Container>
                    </>
     )
}

export default AdvanceSearch;