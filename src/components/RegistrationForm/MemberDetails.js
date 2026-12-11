import React from "react";
import SectionHeader from "../Shared/SectionHeader";
import { Table } from "react-bootstrap";

const MemberDetails = ({ shgData }) => {
  const members = shgData?.srlm?.listSrlmSHGMember || [];

  return (
    <>
      <SectionHeader title="Member Details" />
      <Table bordered hover size="sm" className="align-middle">
        <thead>
          <tr className="text-center">
            <th>S.No.</th>
            <th>Member's code</th>
            <th>Member's name</th>
            <th>Bank Name</th>
            <th>Branch Name</th>
            <th>IFSC code</th>
            {/* <th>Address</th> */}
            <th>Mobile Number</th>
          </tr>
        </thead>
        <tbody>
          {members.length > 0 ? (
            members.map((member, index) => (
              <tr key={member.id || index}>
                <td className="text-center">{index + 1}</td>
                <td>{member.shgMemberCode || "—"}</td>
                <td>{member.memberName || "—"}</td>
                <td>{member.bankName || "—"}</td>
                <td>{member.branchName || "—"}</td>
                <td>{member.ifscCode || "—"}</td>
                <td>{member.mobileNo || "—"}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="text-center text-muted">
                No member data available
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </>
  );
};

export default MemberDetails;